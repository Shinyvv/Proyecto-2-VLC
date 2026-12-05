"""Modelos Pydantic de la API (entrada y salida). De ellos se generan los tipos TypeScript."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

ModeloPolvo = Literal["fijo", "lognormal", "beta"]
ModoBarrido = Literal["fijo", "lognormal"]
Estado = Literal["cumple", "atencion", "no_cumple"]
NivelAviso = Literal["error", "warning", "info"]
CategoriaAviso = Literal["limite_fisico", "comportamiento_modelo", "precision_estadistica"]
Comportamiento = Literal["polvo_fijo", "bloqueo", "fov"]
EstadoTrabajo = Literal["en_cola", "en_curso", "cancelando", "terminado", "cancelado", "error"]


# --- Entrada ---------------------------------------------------------------------

class ParametrosEscenario(BaseModel):
    """Valores de los controles de Explorar. Los rangos se comprueban en /api/validar."""

    escenario: str = Field("E0", description="Preset base (plantilla de los parámetros no expuestos)")
    modelo_polvo: ModeloPolvo = "fijo"
    beta_por_m: float = 0.0
    sigma_ln: float = 0.35
    beta_max_por_m: float = 1.5
    p_b: float = 0.0
    t_a_c: float = 25.0
    fov_grados: float = 60.0
    distancia_m: float = 4.0
    p_t_w: float = 1.0
    i_bg_ma: float = 1.0
    realizaciones: int = Field(1000, ge=1, le=20000)
    semilla: int = Field(42, ge=0, le=2**31 - 1)


class SolicitudTrabajo(BaseModel):
    """Recalcular un experimento, la validación Monte Carlo o la región del escenario actual."""

    tipo: Literal["experimento", "validacion", "region"]
    clave: str | None = Field(None, description="Experimento (E1..E6, WIFI) si tipo = experimento")
    modo_polvo: ModoBarrido | None = None
    realizaciones: int | None = Field(None, ge=1, le=20000)
    semilla: int = Field(42, ge=0, le=2**31 - 1)
    bits: int | None = Field(None, ge=1000, le=10_000_000, description="Bits por punto (validación)")
    parametros: ParametrosEscenario | None = Field(None, description="Escenario (tipo = region)")


# --- Salida -----------------------------------------------------------------------

class Salud(BaseModel):
    estado: Literal["ok"]
    version: str


class EscenarioInfo(BaseModel):
    clave: str
    etiqueta: str
    descripcion: str
    resumen_barrido: str
    es_escenario_partida: bool


class Aviso(BaseModel):
    nivel: NivelAviso
    mensaje: str
    campo: str | None = None
    categoria: CategoriaAviso | None = None
    comportamiento: Comportamiento | None = None


class RespuestaValidacion(BaseModel):
    avisos: list[Aviso]
    tiene_errores: bool


class Nave(BaseModel):
    largo_m: float
    ancho_m: float
    alto_m: float


class Geometria(BaseModel):
    tx: tuple[float, float, float]
    rx: tuple[float, float, float]
    nave: Nave
    dz_m: float
    desplazamiento_m: float
    distancia_m: float
    phi_grados: float
    psi_grados: float
    semiangulo_grados: float
    fov_grados: float
    dentro_fov: bool
    dentro_cono: bool
    h0: float
    radio_huella_m: float
    radio_fov_m: float | None = Field(None, description="None si FOV = 90° (sin límite)")
    corte_fov_m: float | None = Field(None, description="Distancia a la que el LED sale del FOV")
    beta_nominal_por_m: float
    particulas_polvo: int
    opacidad_polvo: float
    opacidad_obstaculo: float
    t_j_c: float
    p_t_efectiva_w: float
    i_bg_efectiva_ma: float


class FilaResultado(BaseModel):
    """Una fila de resultados (un punto). Los campos ausentes en un cálculo valen None."""

    experimento: str | None = None
    caso: str | None = None
    distancia_m: float | None = None
    desplazamiento_m: float | None = None
    fov_grados: float | None = None
    modelo_polvo: str | None = None
    beta_por_m: float | None = None
    beta_muestreada_media: float | None = None
    p_b: float | None = None
    fraccion_bloqueada: float | None = None
    t_a_c: float | None = None
    t_j_c: float | None = None
    p_r_w_media: float | None = None
    snr_lineal_media: float | None = None
    snr_db_media: float | None = None
    ber_media: float | None = None
    ber_desv: float | None = None
    outage: float | None = None
    outage_ic_inf: float | None = None
    outage_ic_sup: float | None = None
    ber_mc: float | None = None
    errores_mc: int | None = None
    ber_mc_ic_inf: float | None = None
    ber_mc_ic_sup: float | None = None
    wifi_perdida_trayecto_db: float | None = None
    wifi_snr_db_media: float | None = None
    wifi_ber_media: float | None = None
    wifi_outage: float | None = None
    wifi_outage_ic_inf: float | None = None
    wifi_outage_ic_sup: float | None = None
    semilla: int | None = None
    git_hash: str | None = None


class EstadoEnlace(BaseModel):
    ber: Estado
    outage: Estado
    enlace: Estado = Field(description="El peor de los dos")


class Perdidas(BaseModel):
    """Cascada en dB sobre el estado nominal (β medio, sin bloqueo)."""

    p_t25_dbm: float
    termico_db: float | None
    geometrico_db: float | None
    concentrador_db: float | None
    filtro_db: float
    polvo_db: float
    p_r_dbm: float | None
    fuera_fov: bool


class Ruido(BaseModel):
    """Varianzas de ruido (A²) sobre el estado nominal."""

    shot_senal: float
    shot_fondo: float
    termico: float
    total: float


class DistribucionSnr(BaseModel):
    bordes_db: list[float]
    conteos: list[int]
    n_cero: int = Field(description="Realizaciones con SNR = 0 (bloqueo o fuera del FOV)")
    n_total: int
    n_bajo_umbral: int
    umbral_db: float
    percentiles_db: dict[str, float]


class RespuestaPunto(BaseModel):
    metricas: FilaResultado
    estado: EstadoEnlace
    snr_umbral_db: float
    margen_nominal_db: float | None
    perdidas: Perdidas
    ruido: Ruido
    distribucion: DistribucionSnr
    realizaciones_usadas: int
    vista_previa: bool
    tiempo_ms: float
    en_cache: bool


class DistanciaSegura(BaseModel):
    distancia_m: float | None
    estado: Literal["cruce", "corte_fov", "todo_seguro", "nada_seguro"]


class RespuestaCurva(BaseModel):
    filas: list[FilaResultado]
    realizaciones_usadas: int
    corte_fov_m: float | None
    distancia_maxima_segura: DistanciaSegura
    tiempo_ms: float
    en_cache: bool


class Diferencia(BaseModel):
    campo: str
    valor: float | str
    referencia: float | str


class RespuestaDiferencias(BaseModel):
    coincide: bool
    diferencias: list[Diferencia]


class Precalculo(BaseModel):
    archivo: str
    modo_polvo: ModoBarrido | None
    bits: int | None
    realizaciones: int
    semilla: int
    filas: int
    segundos: float


class ExperimentoInfo(BaseModel):
    clave: str
    titulo: str
    factor: str
    frase: str
    preset: str
    usa_modo_polvo: bool
    realizaciones_defecto: int
    configuracion: list[str]
    snr_umbral_db: float = Field(description="γth (dB) para la BER objetivo del experimento")
    precalculos: list[Precalculo]


class ResultadoTabla(BaseModel):
    filas: list[FilaResultado]
    precalculado: bool
    realizaciones: int | None
    semilla: int
    segundos: float | None
    archivo_csv: str | None = Field(None, description="Ruta para descargar el CSV con nombres originales")


class PuntoCurvaAnalitica(BaseModel):
    """Un punto de la curva continua BER = Q(√SNR) del detector OOK."""

    snr_db: float
    ber: float


class TrabajoCreado(BaseModel):
    id: str
    total: int


class EstadoDeTrabajo(BaseModel):
    id: str
    estado: EstadoTrabajo
    completados: int
    total: int
    segundos: float
    restante_s: float | None
    error: str | None = None
