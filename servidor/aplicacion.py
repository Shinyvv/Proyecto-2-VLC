"""Aplicación FastAPI: rutas /api/* y, si existe, el front compilado (interfaz/dist)."""

from __future__ import annotations

import asyncio
from contextlib import asynccontextmanager
import json
import math
from pathlib import Path
import time

import pandas as pd
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.responses import FileResponse, PlainTextResponse, Response, StreamingResponse

from vlc.receiver import effective_i_bg
from vlc.simulation import ejecutar_punto_con_muestras
from vlc.transmitter import led_optical_power
from vlc.config import SimConfig

from app.core import data
from app.core.geometry import dust_visual, opacidad_obstaculo, scene_geometry
from app.core.params import Issue, config_to_yaml, validate_params

import servidor
from servidor.cache import cache, clave_config
from servidor.campos import ERRORES_CONFIG, ESTADOS, MODELOS_POLVO, MODELOS_POLVO_INVERSO, PARAMETROS, traducir_fila
from servidor.escenario import (
    ESCENARIOS_PARTIDA, EscenarioDesconocido, a_config, con_realizaciones, config_base, desde_config,
)
from servidor.modelos import (
    Aviso, Diferencia, DistanciaSegura, DistribucionSnr, EscenarioInfo, EstadoDeTrabajo, EstadoEnlace,
    ExperimentoInfo, FilaResultado, Geometria, ModoBarrido, Nave, ParametrosEscenario, Perdidas,
    Precalculo, PuntoCurvaAnalitica, RespuestaCurva, RespuestaDiferencias, RespuestaPunto, RespuestaValidacion, ResultadoTabla,
    Ruido, Salud, SolicitudTrabajo, TrabajoCreado,
)
from servidor.planes import SolicitudInvalida
from servidor.trabajos import ESTADOS_FINALES, GestorTrabajos, Trabajo

DIRECTORIO_PRECALCULOS = servidor.RAIZ / "results" / "interfaz"
DIRECTORIO_FRONT = servidor.RAIZ / "interfaz" / "dist"
REALIZACIONES_VISTA_PREVIA = 1000  # P11: tope durante el arrastre del receptor
REALIZACIONES_CURVA = 300  # igual que la app Streamlit anterior
ORDEN_ESTADO = {"ok": 0, "warn": 1, "bad": 2}


@asynccontextmanager
async def ciclo_de_vida(aplicacion: FastAPI):
    aplicacion.state.gestor = GestorTrabajos()
    try:
        yield
    finally:
        aplicacion.state.gestor.cerrar()


app = FastAPI(title="Simulador de Enlace VLC Industrial", version=servidor.VERSION, lifespan=ciclo_de_vida)


# --- Utilidades --------------------------------------------------------------------

PREFIJO_CONFIG_INVALIDA = "Configuración inválida: "


def _aviso(issue: Issue) -> Aviso:
    # Los errores de SimConfig.validate llegan sin campo y con nombres del motor: se traducen y se
    # asocian a su control para que la UI los muestre junto a él
    if issue.campo is None and issue.message.startswith(PREFIJO_CONFIG_INVALIDA):
        termino = issue.message[len(PREFIJO_CONFIG_INVALIDA):].split(" ", 1)[0]
        if termino in ERRORES_CONFIG:
            campo, mensaje = ERRORES_CONFIG[termino]
            return Aviso(nivel=issue.level, mensaje=mensaje, campo=campo, categoria=issue.categoria)
    return Aviso(nivel=issue.level, mensaje=issue.message,
                 campo=PARAMETROS.get(issue.campo, issue.campo) if issue.campo else None,
                 categoria=issue.categoria, comportamiento=issue.comportamiento)


def _avisos(p: ParametrosEscenario) -> tuple[SimConfig, list[Aviso]]:
    try:
        cfg, avisos = a_config(p)
    except EscenarioDesconocido as exc:
        raise HTTPException(404, f"Escenario desconocido: {exc}") from exc
    if not any(a.nivel == "error" for a in avisos):
        avisos += [_aviso(i) for i in validate_params(cfg)]
    return cfg, avisos


def _config_valida(p: ParametrosEscenario) -> SimConfig:
    """SimConfig del escenario o 422 con los avisos de error (la UI conserva el último estado válido)."""
    cfg, avisos = _avisos(p)
    if any(a.nivel == "error" for a in avisos):
        raise HTTPException(422, detail={"avisos": [a.model_dump() for a in avisos]})
    return cfg


def _filas(df: pd.DataFrame) -> list[FilaResultado]:
    return [FilaResultado(**traducir_fila(r)) for r in df.to_dict("records")]


def _csv(df: pd.DataFrame, nombre: str) -> Response:
    """CSV UTF-8 con BOM (Excel) y nombres de columna originales."""
    cuerpo = df.drop(columns=[c for c in ("snr_db_plot", "ber_plot") if c in df]).to_csv(index=False)
    return Response(cuerpo.encode("utf-8-sig"), media_type="text/csv",
                    headers={"Content-Disposition": f'attachment; filename="{nombre}"'})


def _estado(ber: float, p_out: float, objetivo: float) -> EstadoEnlace:
    e_ber, e_out = data.ber_status(ber, objetivo), data.outage_status(p_out)
    peor = max(e_ber, e_out, key=ORDEN_ESTADO.get)
    return EstadoEnlace(ber=ESTADOS[e_ber], outage=ESTADOS[e_out], enlace=ESTADOS[peor])


def _manifiesto() -> dict:
    ruta = DIRECTORIO_PRECALCULOS / "manifiesto.json"
    if not ruta.exists():
        return {"semilla": 42, "archivos": {}}
    return json.loads(ruta.read_text(encoding="utf-8"))


def _precalculo(nombre: str) -> ResultadoTabla:
    info = _manifiesto()["archivos"].get(nombre)
    if info is None:
        raise HTTPException(404, f"No hay resultados precalculados: {nombre}. Ejecuta precalcular_interfaz.py")
    df = pd.read_csv(DIRECTORIO_PRECALCULOS / nombre)
    return ResultadoTabla(filas=_filas(df), precalculado=True, realizaciones=info["realizaciones"],
                          semilla=info["semilla"], segundos=info["segundos"],
                          archivo_csv=f"/api/resultados/{nombre}")


def _nombre_precalculo(clave: str, modo: ModoBarrido | None) -> str:
    exp = data.EXPERIMENTOS.get(clave)
    if exp is None:
        raise HTTPException(404, f"Experimento desconocido: {clave}")
    if exp.usa_modo_polvo:
        return f"{clave.lower()}_{MODELOS_POLVO[modo or 'lognormal']}.csv"
    return f"{clave.lower()}.csv"


def _gestor(request: Request) -> GestorTrabajos:
    return request.app.state.gestor


def _trabajo(request: Request, id_trabajo: str) -> Trabajo:
    trabajo = _gestor(request).obtener(id_trabajo)
    if trabajo is None:
        raise HTTPException(404, "Trabajo no encontrado")
    return trabajo


def _estado_trabajo(t: Trabajo) -> EstadoDeTrabajo:
    return EstadoDeTrabajo(id=t.id, estado=t.estado, completados=t.completados, total=t.total,
                           segundos=round(t.segundos, 3),
                           restante_s=None if t.restante_s is None else round(t.restante_s, 2), error=t.error)


# --- Rutas: escenarios y validación -------------------------------------------------

@app.get("/api/salud", response_model=Salud)
def salud() -> Salud:
    return Salud(estado="ok", version=servidor.VERSION)


@app.get("/api/escenarios", response_model=list[EscenarioInfo])
def escenarios() -> list[EscenarioInfo]:
    from app.core.presets import list_presets

    return [EscenarioInfo(clave=k, etiqueta=i.label, descripcion=i.description, resumen_barrido=i.sweep_summary,
                          es_escenario_partida=k in ESCENARIOS_PARTIDA)
            for k, i in list_presets().items()]


@app.get("/api/escenarios/{clave}/parametros", response_model=ParametrosEscenario)
def parametros_escenario(clave: str) -> ParametrosEscenario:
    try:
        return desde_config(config_base(clave), clave)
    except EscenarioDesconocido as exc:
        raise HTTPException(404, f"Escenario desconocido: {clave}") from exc


@app.post("/api/validar", response_model=RespuestaValidacion)
def validar(p: ParametrosEscenario) -> RespuestaValidacion:
    _, avisos = _avisos(p)
    return RespuestaValidacion(avisos=avisos, tiene_errores=any(a.nivel == "error" for a in avisos))


@app.post("/api/geometria", response_model=Geometria)
def geometria(p: ParametrosEscenario) -> Geometria:
    cfg = _config_valida(p)
    g = scene_geometry(cfg)
    beta = data.beta_nominal(cfg)
    particulas, opacidad = dust_visual(beta)
    t_j = data.estado_nominal(cfg).t_j_c
    return Geometria(
        tx=(g.tx_x, g.tx_y, g.tx_z), rx=(g.rx_x, g.rx_y, g.rx_z),
        nave=Nave(largo_m=cfg.geometry.room_length_m, ancho_m=cfg.geometry.room_width_m,
                  alto_m=cfg.geometry.ceiling_height_m),
        dz_m=g.dz_m, desplazamiento_m=g.lateral_offset_m, distancia_m=g.distance_m,
        phi_grados=g.phi_deg, psi_grados=g.psi_deg, semiangulo_grados=g.half_angle_deg, fov_grados=g.fov_deg,
        dentro_fov=g.in_fov, dentro_cono=g.in_half_power_cone, h0=g.h0,
        radio_huella_m=g.half_power_radius_m,
        radio_fov_m=g.fov_radius_m if math.isfinite(g.fov_radius_m) else None,
        corte_fov_m=data.fov_cutoff_distance(cfg),
        beta_nominal_por_m=beta, particulas_polvo=particulas, opacidad_polvo=opacidad,
        opacidad_obstaculo=opacidad_obstaculo(cfg.environment.blockage.p_b),
        t_j_c=t_j, p_t_efectiva_w=led_optical_power(cfg, t_j), i_bg_efectiva_ma=effective_i_bg(cfg) * 1e3,
    )


# --- Rutas: punto y curva -------------------------------------------------------------

def _calcular_punto(cfg: SimConfig) -> dict:
    inicio = time.perf_counter()
    fila, muestras = ejecutar_punto_con_muestras(cfg)
    ms = (time.perf_counter() - inicio) * 1000.0
    umbral_db = data.snr_threshold_db(cfg.experiment.ber_target)
    return {
        "fila": fila,
        "umbral_db": umbral_db,
        "margen": data.margen_nominal_db(cfg),
        "perdidas": data.perdidas_nominales(cfg),
        "ruido": data.ruido_nominal(cfg),
        "distribucion": data.distribucion_snr(muestras["snr"], umbral_db),
        "tiempo_ms": ms,
    }


@app.post("/api/punto", response_model=RespuestaPunto)
def punto(p: ParametrosEscenario, vista_previa: bool = False, formato: str = Query("json", pattern="^(json|csv)$")):
    cfg = _config_valida(p)
    n_total = cfg.experiment.n_realizations
    n = min(n_total, REALIZACIONES_VISTA_PREVIA) if vista_previa else n_total
    cfg_n = con_realizaciones(cfg, n)
    r, en_cache = cache.obtener_o_calcular(clave_config("punto", cfg_n), lambda: _calcular_punto(cfg_n))
    if formato == "csv":
        return _csv(pd.DataFrame([r["fila"]]), "enlace_punto.csv")
    fila = r["fila"]
    return RespuestaPunto(
        metricas=FilaResultado(**traducir_fila(fila)),
        estado=_estado(fila["ber_mean"], fila["outage_prob"], cfg.experiment.ber_target),
        snr_umbral_db=r["umbral_db"], margen_nominal_db=r["margen"],
        perdidas=Perdidas(**r["perdidas"]), ruido=Ruido(**r["ruido"]),
        distribucion=DistribucionSnr(**r["distribucion"]),
        realizaciones_usadas=n, vista_previa=n < n_total,
        tiempo_ms=round(r["tiempo_ms"], 1), en_cache=en_cache,
    )


@app.post("/api/curva", response_model=RespuestaCurva)
def curva(p: ParametrosEscenario, formato: str = Query("json", pattern="^(json|csv)$")):
    cfg = _config_valida(p)
    n = min(cfg.experiment.n_realizations, REALIZACIONES_CURVA)

    def calcular() -> dict:
        inicio = time.perf_counter()
        df = data.distance_curve(cfg, n_realizations=n, with_wifi=False)
        return {"df": df, "tiempo_ms": (time.perf_counter() - inicio) * 1000.0}

    r, en_cache = cache.obtener_o_calcular(clave_config("curva", cfg, n=n), calcular)
    df = r["df"]
    if formato == "csv":
        return _csv(df, "enlace_vs_distancia.csv")
    corte = data.fov_cutoff_distance(cfg)
    segura = data.distancia_maxima_segura(df, cfg.experiment.ber_target, corte_fov_m=corte)
    return RespuestaCurva(
        filas=_filas(df), realizaciones_usadas=n, corte_fov_m=corte,
        distancia_maxima_segura=DistanciaSegura(**segura),
        tiempo_ms=round(r["tiempo_ms"], 1), en_cache=en_cache,
    )


@app.post("/api/region/diferencias", response_model=RespuestaDiferencias)
def region_diferencias(p: ParametrosEscenario, modo_polvo: ModoBarrido | None = None) -> RespuestaDiferencias:
    """En qué difiere el escenario del mapa E5 (además de β y d). Si coincide, su punto se marca en el mapa.

    `modo_polvo` elige el mapa con el que se compara (por defecto, lognormal, como en el informe).
    """
    cfg = _config_valida(p)
    difs = []
    for d in data.diferencias_con_region(cfg, MODELOS_POLVO[modo_polvo] if modo_polvo else None):
        valor, ref = d["valor"], d["referencia"]
        if d["campo"] == "dust_model":
            valor, ref = MODELOS_POLVO_INVERSO[valor], MODELOS_POLVO_INVERSO[ref]
        difs.append(Diferencia(campo=PARAMETROS[d["campo"]], valor=valor, referencia=ref))
    return RespuestaDiferencias(coincide=not difs, diferencias=difs)


@app.post("/api/configuracion/exportar", response_class=PlainTextResponse)
def exportar_configuracion(p: ParametrosEscenario) -> PlainTextResponse:
    cfg = _config_valida(p)
    return PlainTextResponse(config_to_yaml(cfg), media_type="text/yaml",
                             headers={"Content-Disposition": f'attachment; filename="vlc_config_{p.escenario.lower()}.yaml"'})


# --- Rutas: experimentos, validación y precalculados ---------------------------------

@app.get("/api/experimentos", response_model=list[ExperimentoInfo])
def experimentos() -> list[ExperimentoInfo]:
    archivos = _manifiesto()["archivos"]
    out = []
    for clave, e in data.EXPERIMENTOS.items():
        pre = [Precalculo(archivo=a, modo_polvo=MODELOS_POLVO_INVERSO.get(i["modo"]) if i["modo"] else None,
                          bits=i.get("bits"), realizaciones=i["realizaciones"], semilla=i["semilla"],
                          filas=i["filas"], segundos=i["segundos"])
               for a, i in archivos.items() if i["clave"] == clave]
        cfg = data.config_preset(e.preset)
        out.append(ExperimentoInfo(clave=clave, titulo=e.titulo, factor=e.factor, frase=e.frase, preset=e.preset,
                                   usa_modo_polvo=e.usa_modo_polvo, realizaciones_defecto=e.realizaciones_defecto,
                                   configuracion=data.resumen_configuracion(cfg),
                                   snr_umbral_db=data.snr_threshold_db(cfg.experiment.ber_target),
                                   precalculos=pre))
    return out


@app.get("/api/experimentos/{clave}", response_model=ResultadoTabla)
def experimento(clave: str, modo_polvo: ModoBarrido | None = None) -> ResultadoTabla:
    return _precalculo(_nombre_precalculo(clave.upper(), modo_polvo))


@app.get("/api/validacion", response_model=ResultadoTabla)
def validacion(bits: int = 1_000_000) -> ResultadoTabla:
    return _precalculo(f"mc_{bits}.csv")


@app.get("/api/validacion/curva-analitica", response_model=list[PuntoCurvaAnalitica])
def curva_analitica(snr_db_min: float = Query(..., ge=-20, le=60), snr_db_max: float = Query(..., ge=-20, le=60),
                    puntos: int = Query(200, ge=2, le=1000)) -> list[PuntoCurvaAnalitica]:
    """BER = Q(√SNR) continua entre dos SNR (dB), para dibujarla junto a los puntos Monte Carlo."""
    if snr_db_max <= snr_db_min:
        raise HTTPException(422, "snr_db_max debe ser mayor que snr_db_min")
    df = data.analytic_curve(snr_db_min, snr_db_max, n=puntos)
    return [PuntoCurvaAnalitica(snr_db=float(r.snr_db), ber=float(r.ber)) for r in df.itertuples()]


@app.get("/api/resultados/{nombre}")
def resultado_csv(nombre: str) -> Response:
    if nombre not in _manifiesto()["archivos"]:  # solo archivos conocidos: sin rutas arbitrarias
        raise HTTPException(404, "Archivo desconocido")
    return _csv(pd.read_csv(DIRECTORIO_PRECALCULOS / nombre), nombre)


# --- Rutas: trabajos --------------------------------------------------------------------

@app.post("/api/trabajos", response_model=TrabajoCreado, status_code=201)
def crear_trabajo(s: SolicitudTrabajo, request: Request) -> TrabajoCreado:
    try:
        t = _gestor(request).lanzar(s.model_dump())
    except (SolicitudInvalida, ValueError, KeyError) as exc:
        raise HTTPException(422, str(exc)) from exc
    return TrabajoCreado(id=t.id, total=t.total)


@app.get("/api/trabajos/{id_trabajo}", response_model=EstadoDeTrabajo)
def estado_trabajo(id_trabajo: str, request: Request) -> EstadoDeTrabajo:
    return _estado_trabajo(_trabajo(request, id_trabajo))


@app.delete("/api/trabajos/{id_trabajo}", response_model=EstadoDeTrabajo)
def cancelar_trabajo(id_trabajo: str, request: Request) -> EstadoDeTrabajo:
    _trabajo(request, id_trabajo)
    return _estado_trabajo(_gestor(request).cancelar(id_trabajo))


def _resultado_terminado(request: Request, id_trabajo: str) -> tuple[Trabajo, pd.DataFrame]:
    t = _trabajo(request, id_trabajo)
    if t.estado != "terminado" or t.resultado is None:
        raise HTTPException(409, f"El trabajo no ha terminado (estado: {t.estado})")
    return t, t.resultado


@app.get("/api/trabajos/{id_trabajo}/resultado", response_model=ResultadoTabla)
def resultado_trabajo(id_trabajo: str, request: Request) -> ResultadoTabla:
    t, df = _resultado_terminado(request, id_trabajo)
    return ResultadoTabla(filas=_filas(df), precalculado=False, realizaciones=t.solicitud.get("realizaciones"),
                          semilla=t.solicitud.get("semilla", 42), segundos=round(t.segundos, 2),
                          archivo_csv=f"/api/trabajos/{t.id}/resultado.csv")


@app.get("/api/trabajos/{id_trabajo}/resultado.csv")
def resultado_trabajo_csv(id_trabajo: str, request: Request) -> Response:
    t, df = _resultado_terminado(request, id_trabajo)
    return _csv(df, f"trabajo_{t.id}.csv")


@app.get("/api/trabajos/{id_trabajo}/eventos")
async def eventos_trabajo(id_trabajo: str, request: Request) -> StreamingResponse:
    """Progreso por SSE: eventos 'progreso' al cambiar y un evento 'fin' con el estado final."""
    _trabajo(request, id_trabajo)

    async def generar():
        ultimo = None
        while True:
            if await request.is_disconnected():
                return
            t = _gestor(request).obtener(id_trabajo)
            if t is None:
                return
            estado = _estado_trabajo(t).model_dump_json()
            if t.estado in ESTADOS_FINALES:
                yield f"event: fin\ndata: {estado}\n\n"
                return
            if estado != ultimo:
                yield f"event: progreso\ndata: {estado}\n\n"
                ultimo = estado
            await asyncio.sleep(0.2)

    return StreamingResponse(generar(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


# --- Front compilado (modo demo: un solo proceso) ----------------------------------------

if DIRECTORIO_FRONT.exists():
    @app.get("/{ruta:path}", include_in_schema=False)
    def front(ruta: str) -> FileResponse:
        if ruta.startswith("api/"):
            raise HTTPException(404)
        archivo = (DIRECTORIO_FRONT / ruta).resolve()
        if ruta and archivo.is_file() and DIRECTORIO_FRONT.resolve() in archivo.parents:
            return FileResponse(archivo)
        return FileResponse(DIRECTORIO_FRONT / "index.html")  # rutas del cliente (React Router)
