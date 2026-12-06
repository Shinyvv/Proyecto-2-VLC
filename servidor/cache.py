"""Caché LRU en memoria con la misma clave que usaba la app Streamlit (configuración serializada)."""

from __future__ import annotations

from collections import OrderedDict
import json
import threading
from typing import Any, Callable

from vlc.config import SimConfig

MAX_ENTRADAS = 256


class CacheLru:
    """Diccionario LRU seguro entre hilos."""

    def __init__(self, maximo: int = MAX_ENTRADAS) -> None:
        self._datos: OrderedDict[str, Any] = OrderedDict()
        self._maximo = maximo
        self._cerrojo = threading.Lock()

    def obtener_o_calcular(self, clave: str, calcular: Callable[[], Any]) -> tuple[Any, bool]:
        """Devuelve (valor, en_cache). El cálculo se hace fuera del cerrojo."""
        with self._cerrojo:
            if clave in self._datos:
                self._datos.move_to_end(clave)
                return self._datos[clave], True
        valor = calcular()
        with self._cerrojo:
            self._datos[clave] = valor
            self._datos.move_to_end(clave)
            while len(self._datos) > self._maximo:
                self._datos.popitem(last=False)
        return valor, False

    def vaciar(self) -> None:
        with self._cerrojo:
            self._datos.clear()


def clave_config(tipo: str, cfg: SimConfig, **extra: Any) -> str:
    """Clave estable: tipo de cálculo + configuración completa en JSON ordenado."""
    return json.dumps({"tipo": tipo, "cfg": cfg.to_dict(), **extra}, sort_keys=True)


cache = CacheLru()
