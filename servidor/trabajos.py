"""Trabajos largos (barridos, región, validación) en un proceso aparte, con progreso y cancelación.

Un único proceso trabajador (precalentado) ejecuta los trabajos en orden de llegada. Así el
bucle Python del motor no compite por el GIL con las peticiones interactivas (arrastre del receptor).
El progreso llega por una cola; la cancelación es cooperativa: el trabajador consulta, tras cada
punto, si su número coincide con el valor compartido `numero_a_cancelar`.
"""

from __future__ import annotations

from concurrent.futures import Future, ProcessPoolExecutor
from concurrent.futures.process import BrokenProcessPool
from dataclasses import dataclass, field
import itertools
import multiprocessing as mp
import queue
import threading
import time
import uuid

import pandas as pd

from servidor.planes import construir_plan

ESTADOS_FINALES = {"terminado", "cancelado", "error"}
MAX_TRABAJOS_GUARDADOS = 30

# Variables del proceso trabajador (las fija el inicializador)
_cola_progreso = None
_numero_a_cancelar = None


def _iniciar_trabajador(cola, numero_a_cancelar) -> None:
    global _cola_progreso, _numero_a_cancelar
    _cola_progreso = cola
    _numero_a_cancelar = numero_a_cancelar
    import servidor  # noqa: F401  (rutas de src/ y de la raíz)
    from app.core import data  # noqa: F401  (precarga numpy, pandas y scipy)


def _calentar() -> bool:
    return True


def _ejecutar(numero: int, solicitud: dict) -> dict:
    """Se ejecuta en el proceso trabajador."""
    from app.core import data
    from vlc.simulation import SimulacionCancelada

    plan = construir_plan(solicitud)
    total = data.puntos_del_plan(plan)
    _cola_progreso.put((numero, 0, total))

    def al_progresar(completados: int, _total: int) -> bool:
        _cola_progreso.put((numero, completados, total))
        return _numero_a_cancelar.value != numero

    try:
        df = data.ejecutar_plan(plan, al_progresar=al_progresar)
    except SimulacionCancelada:
        return {"cancelado": True}
    return {"cancelado": False, "registros": df.to_dict("records"), "columnas": list(df.columns)}


@dataclass
class Trabajo:
    """Estado de un trabajo en el proceso principal."""

    id: str
    numero: int
    solicitud: dict
    total: int
    completados: int = 0
    estado: str = "en_cola"
    creado: float = field(default_factory=time.monotonic)
    inicio: float | None = None
    fin: float | None = None
    error: str | None = None
    resultado: pd.DataFrame | None = None
    futuro: Future | None = None

    @property
    def segundos(self) -> float:
        if self.inicio is None:
            return 0.0
        return (self.fin or time.monotonic()) - self.inicio

    @property
    def restante_s(self) -> float | None:
        if self.estado != "en_curso" or self.completados <= 0:
            return None
        return self.segundos / self.completados * (self.total - self.completados)


class GestorTrabajos:
    """Crea, sigue y cancela trabajos."""

    def __init__(self) -> None:
        self._contexto = mp.get_context("spawn")
        self._cola = self._contexto.Queue()
        self._numero_a_cancelar = self._contexto.Value("q", -1)
        self._pool = self._crear_pool()
        self._trabajos: dict[str, Trabajo] = {}
        self._por_numero: dict[int, Trabajo] = {}
        self._contador = itertools.count(1)
        self._cerrojo = threading.Lock()
        self._activo = True
        self._lector = threading.Thread(target=self._leer_progreso, name="lector-progreso", daemon=True)
        self._lector.start()
        self._pool.submit(_calentar)  # arranca el proceso ya, no en el primer "Recalcular"

    # --- API pública -------------------------------------------------------------

    def lanzar(self, solicitud: dict) -> Trabajo:
        from app.core import data

        total = data.puntos_del_plan(construir_plan(solicitud))  # valida la solicitud aquí
        numero = next(self._contador)
        trabajo = Trabajo(id=uuid.uuid4().hex[:12], numero=numero, solicitud=solicitud, total=total)
        with self._cerrojo:
            self._trabajos[trabajo.id] = trabajo
            self._por_numero[numero] = trabajo
            self._recortar()
        try:
            trabajo.futuro = self._pool.submit(_ejecutar, numero, solicitud)
        except BrokenProcessPool:
            # El proceso trabajador murió (p. ej., sin memoria): se recrea una vez y se reintenta
            self._pool = self._crear_pool()
            trabajo.futuro = self._pool.submit(_ejecutar, numero, solicitud)
        trabajo.futuro.add_done_callback(lambda f, t=trabajo: self._al_terminar(t, f))
        return trabajo

    def obtener(self, id_trabajo: str) -> Trabajo | None:
        with self._cerrojo:
            return self._trabajos.get(id_trabajo)

    def cancelar(self, id_trabajo: str) -> Trabajo | None:
        trabajo = self.obtener(id_trabajo)
        if trabajo is None or trabajo.estado in ESTADOS_FINALES:
            return trabajo
        if trabajo.futuro is not None and trabajo.futuro.cancel():
            trabajo.estado, trabajo.fin = "cancelado", time.monotonic()
            return trabajo
        self._numero_a_cancelar.value = trabajo.numero
        trabajo.estado = "cancelando"
        return trabajo

    def cerrar(self) -> None:
        self._activo = False
        self._pool.shutdown(wait=False, cancel_futures=True)

    # --- Interno -----------------------------------------------------------------

    def _crear_pool(self) -> ProcessPoolExecutor:
        return ProcessPoolExecutor(
            max_workers=1, mp_context=self._contexto,
            initializer=_iniciar_trabajador, initargs=(self._cola, self._numero_a_cancelar),
        )

    def _leer_progreso(self) -> None:
        while self._activo:
            try:
                numero, completados, total = self._cola.get(timeout=0.2)
            except queue.Empty:
                continue
            except (EOFError, OSError):
                break
            trabajo = self._por_numero.get(numero)
            if trabajo is None or trabajo.estado in ESTADOS_FINALES:
                continue
            if trabajo.inicio is None:
                trabajo.inicio = time.monotonic()
            if trabajo.estado == "en_cola":
                trabajo.estado = "en_curso"
            trabajo.completados, trabajo.total = completados, total

    def _al_terminar(self, trabajo: Trabajo, futuro: Future) -> None:
        trabajo.fin = time.monotonic()
        if trabajo.inicio is None:
            trabajo.inicio = trabajo.fin
        if futuro.cancelled():
            trabajo.estado = "cancelado"
            return
        excepcion = futuro.exception()
        if excepcion is not None:
            trabajo.estado, trabajo.error = "error", str(excepcion)
            return
        salida = futuro.result()
        if salida["cancelado"]:
            trabajo.estado = "cancelado"
            return
        trabajo.resultado = pd.DataFrame(salida["registros"], columns=salida["columnas"])
        trabajo.completados = trabajo.total
        trabajo.estado = "terminado"

    def _recortar(self) -> None:
        """Olvida los trabajos terminados más antiguos (llamar con el cerrojo tomado)."""
        terminados = [t for t in self._trabajos.values() if t.estado in ESTADOS_FINALES]
        while len(self._trabajos) > MAX_TRABAJOS_GUARDADOS and terminados:
            viejo = terminados.pop(0)
            self._trabajos.pop(viejo.id, None)
            self._por_numero.pop(viejo.numero, None)
