"""Preparación de datos para las pestañas: todo pasa por vlc.simulation.run.

Cada función recibe un `runner` (por defecto `vlc.simulation.run`) para poder inyectar
una versión con caché desde la API (servidor/cache.py) y probar sin la UI.
"""

from __future__ import annotations

from copy import deepcopy
from dataclasses import dataclass
import math
from typing import Callable, Literal

import numpy as np
import pandas as pd

from vlc import metrics
from vlc.config import SimConfig
from vlc.simulation import run

Runner = Callable[..., pd.DataFrame]
Status = Literal["ok", "warn", "bad"]

BER_FLOOR: float = 1e-12  # piso para graficar en escala log
BER_SATURATION: float = 0.49  # por encima, la BER se considera saturada en 0.5
OUTAGE_WARN: float = 0.01  # criterio orientativo de estado para el outage
OUTAGE_BAD: float = 0.10


# ---------------------------------------------------------------------------
# Utilidades de formato y estado
# ---------------------------------------------------------------------------

def fov_label(cfg: SimConfig) -> str:
    """Etiqueta del FOV usado (se añade a títulos y tablas)."""
    return f"FOV = {cfg.receiver.fov_deg:.0f}°"


def scenario_label(cfg: SimConfig) -> str:
    """Resumen corto del escenario: d, FOV, polvo, bloqueo y temperatura."""
    d = cfg.environment.dust
    if d.model == "beta":
        dust = f"β~Beta(máx {d.beta_max_per_m:.2f})"
    else:
        dust = f"β = {d.beta_per_m:.3g} m⁻¹ ({d.model})"
    return (
        f"d = {cfg.geometry.distance_m:.2f} m · {fov_label(cfg)} · {dust} · "
        f"p_b = {cfg.environment.blockage.p_b:.2f} · T_a = {cfg.environment.temperature.t_a_c:.0f} °C"
    )


def ber_status(ber: float, target: float) -> Status:
    """Estado del enlace según el umbral de BER."""
    return "ok" if ber <= target else "bad"


def outage_status(p_out: float) -> Status:
    """Estado orientativo del outage (≤1 % bien, ≤10 % atención, mayor = mal)."""
    if p_out <= OUTAGE_WARN:
        return "ok"
    if p_out <= OUTAGE_BAD:
        return "warn"
    return "bad"


def snr_threshold_db(ber_target: float) -> float:
    """Umbral γ_th en dB para la BER objetivo."""
    return 10.0 * math.log10(metrics.snr_threshold_for_ber(ber_target))


def clip_ber(values: pd.Series | np.ndarray) -> np.ndarray:
    """Recorta la BER a [BER_FLOOR, 0.5] para graficar en escala logarítmica."""
    return np.clip(np.asarray(values, dtype=float), BER_FLOOR, 0.5)


def mask_saturated_snr(df: pd.DataFrame, snr_col: str = "snr_db_mean", ber_col: str = "ber_mean") -> pd.Series:
    """SNR en dB con NaN donde la BER ya está saturada (≈0.5) o la SNR es -inf."""
    snr = df[snr_col].astype(float).replace([-np.inf, np.inf], np.nan)
    return snr.where(df[ber_col].astype(float) < BER_SATURATION)


def format_power(p_w: float) -> tuple[str, str]:
    """Potencia en la unidad más legible y en dBm: ('3.67 µW', '-24.4 dBm')."""
    if p_w <= 0:
        return "0 W", "—"
    dbm = 10.0 * math.log10(p_w / 1e-3)
    for unit, scale in (("W", 1.0), ("mW", 1e-3), ("µW", 1e-6), ("nW", 1e-9), ("pW", 1e-12)):
        if p_w >= scale:
            return f"{p_w / scale:.3g} {unit}", f"{dbm:.1f} dBm"
    return f"{p_w:.2e} W", f"{dbm:.1f} dBm"


def format_ber(ber: float) -> str:
    """BER legible; por debajo del piso numérico se muestra como '< 1e-12'."""
    if ber < BER_FLOOR:
        return "< 1e-12"
    return f"{ber:.2e}"


# ---------------------------------------------------------------------------
# Cálculos
# ---------------------------------------------------------------------------

def with_sweep(cfg: SimConfig, sweep: dict[str, list[float]], n_realizations: int | None = None) -> SimConfig:
    """Copia de cfg con el barrido indicado (y n_realizations opcional)."""
    c = deepcopy(cfg)
    c.experiment.sweep = {k: [float(v) for v in vals] for k, vals in sweep.items()}
    if n_realizations is not None:
        c.experiment.n_realizations = int(n_realizations)
    return c


def link_point(cfg: SimConfig, runner: Runner = run) -> dict[str, float]:
    """Métricas del punto actual (una fila de simulation.run) más el umbral γ_th."""
    c = with_sweep(cfg, {})
    row = runner(c).iloc[0].to_dict()
    row["snr_th_db"] = snr_threshold_db(cfg.experiment.ber_target)
    return row


def distance_grid(cfg: SimConfig, d_max: float | None = None, n: int = 15) -> list[float]:
    """Distancias desde dz hasta d_max (por defecto, el borde de la nave)."""
    g = cfg.geometry
    dz = g.vertical_separation_m
    if d_max is None:
        d_max = math.hypot(dz, 0.5 * g.room_length_m)
    vals = np.linspace(dz, d_max, n)
    return [round(float(v), 4) for v in vals]


def fov_cutoff_distance(cfg: SimConfig) -> float | None:
    """Distancia a partir de la cual el LED sale del FOV (receptor mirando hacia arriba).

    Con normales verticales, ψ = arctan(x/dz), así que el corte ocurre en d = dz / cos(FOV).
    Devuelve None si FOV = 90° (no hay corte).
    """
    fov = cfg.receiver.fov_deg
    if fov >= 89.999:
        return None
    return cfg.geometry.vertical_separation_m / math.cos(math.radians(fov))


def distance_curve(
    cfg: SimConfig,
    n_realizations: int = 300,
    n_points: int = 15,
    with_wifi: bool = True,
    runner: Runner = run,
) -> pd.DataFrame:
    """BER, outage y SNR (VLC y opcionalmente Wi-Fi) contra distancia para el escenario actual."""
    c = with_sweep(cfg, {"distance_m": distance_grid(cfg, n=n_points)}, n_realizations)
    c.wifi_comparison.enabled = with_wifi
    df = runner(c)
    df["snr_db_plot"] = mask_saturated_snr(df)
    return df


REALIZATION_OPTIONS: list[int] = [100, 200, 300, 500, 1000, 2000]


@dataclass(frozen=True)
class SweepSpec:
    """Definición de un barrido E1–E5 en la zona informativa."""

    key: str
    title: str
    preset: str
    sweep: dict[str, list[float]]
    default_realizations: int
    uses_dust_mode: bool
    note: str


def e1_beta_grid() -> list[float]:
    """β de 0 a 0.2 m⁻¹ con más resolución donde la BER cruza 1e-3 (0–0.06)."""
    fine = np.linspace(0.0, 0.06, 25)
    coarse = np.linspace(0.07, 0.20, 14)
    return [round(float(v), 4) for v in np.unique(np.concatenate([fine, coarse]))]


SWEEPS: dict[str, SweepSpec] = {
    "E1": SweepSpec(
        "E1", "E1 · BER y outage vs polvo", "E1",
        {"beta_per_m": e1_beta_grid()}, 1000, True,
        "d = 9 m. Más puntos entre β = 0 y 0.06 m⁻¹, donde la BER cruza 1e-3.",
    ),
    "E2": SweepSpec(
        "E2", "E2 · BER vs distancia", "E2",
        {"distance_m": [round(4.0 + 0.25 * i, 2) for i in range(21)], "beta_per_m": [0.0, 0.1, 0.2]},
        300, True,
        "Tres niveles de polvo; d de 4 a 9 m en pasos de 0.25 m.",
    ),
    "E3": SweepSpec(
        "E3", "E3 · Outage vs bloqueo", "E3",
        {"p_b": [round(0.025 * i, 3) for i in range(13)]}, 2000, False,
        "Aire limpio, d = 4 m. La referencia teórica es P_out = p_b.",
    ),
    "E4": SweepSpec(
        "E4", "E4 · Efecto de la temperatura", "E4",
        {"t_a_c": [25.0 + 5.0 * i for i in range(10)]}, 500, False,
        "Dos casos: referencia (d = 4 m, β = 0) y cerca de la transición (d = 6 m, β = 0.2 m⁻¹).",
    ),
    "E5": SweepSpec(
        "E5", "E5 · Mapa de calor β × d", "E5",
        {"beta_per_m": [round(0.02 * i, 3) for i in range(16)],
         "distance_m": [round(4.5 + 0.25 * i, 2) for i in range(19)]},
        200, True,
        "β de 0 a 0.3 m⁻¹ y d de 4.5 a 9 m: la franja donde la BER pasa de < 1e-12 a ~0.5.",
    ),
}


def prepare_sweep_config(
    base: SimConfig,
    spec: SweepSpec,
    n_realizations: int,
    dust_model: str | None = None,
    seed: int | None = None,
) -> SimConfig:
    """Configuración lista para `run` a partir del YAML del experimento y la zona informativa."""
    c = with_sweep(base, spec.sweep, n_realizations)
    if spec.uses_dust_mode and dust_model is not None:
        c.environment.dust.model = dust_model
        if dust_model == "lognormal" and c.environment.dust.sigma_ln <= 0:
            c.environment.dust.sigma_ln = 0.35
    if seed is not None:
        c.experiment.seed = int(seed)
    return c


def e4_sensitivity_config(base_e4: SimConfig) -> SimConfig:
    """Caso de sensibilidad de E4 (igual que run_all.py): d = 6 m, β = 0.2, FOV = 90°."""
    c = deepcopy(base_e4)
    c.geometry.rx_lateral_offset_m = c.geometry.lateral_offset_for_distance(6.0)
    c.receiver.fov_deg = 90.0
    c.environment.dust.beta_per_m = 0.2
    return c


def run_sweep(cfg: SimConfig, runner: Runner = run) -> pd.DataFrame:
    """Ejecuta el barrido y añade columnas para graficar."""
    df = runner(cfg)
    df["ber_plot"] = clip_ber(df["ber_mean"])
    df["snr_db_plot"] = mask_saturated_snr(df)
    return df


def heatmap_matrix(df: pd.DataFrame, value: str) -> pd.DataFrame:
    """Pivot β (filas) × d (columnas) de la columna pedida."""
    return df.pivot_table(index="beta_per_m", columns="distance_m", values=value)


# ---------------------------------------------------------------------------
# Validación Monte Carlo
# ---------------------------------------------------------------------------

MC_BETAS: list[float] = [0.005, 0.015, 0.025, 0.035, 0.05, 0.07, 0.10]


def mc_validation_config(base_e1: SimConfig, n_bits: int, seed: int, betas: list[float] | None = None) -> SimConfig:
    """Igual que run_all.py: escenario E1 con β fijo, 1 realización y n_bits por punto."""
    c = deepcopy(base_e1)
    c.environment.dust.model = "fixed"
    c.experiment.n_realizations = 1
    c.experiment.n_bits_mc = int(n_bits)
    c.experiment.seed = int(seed)
    c.experiment.sweep = {"beta_per_m": list(betas or MC_BETAS)}
    return c


def mc_validation_table(df: pd.DataFrame, min_errors: int = 100) -> pd.DataFrame:
    """Tabla de validación: ¿cae la BER semianalítica dentro del IC de Wilson?"""
    out = pd.DataFrame({
        "β (m⁻¹)": df["beta_per_m"],
        "SNR (dB)": df["snr_db_mean"].round(2),
        "BER semianalítica": df["ber_mean"],
        "BER Monte Carlo": df["ber_mc"],
        "IC 95 % inf.": df["ber_mc_ci_low"],
        "IC 95 % sup.": df["ber_mc_ci_high"],
        "Errores": df["mc_errors"].astype(int),
    })
    out["Dentro del IC"] = (df["ber_mean"] >= df["ber_mc_ci_low"]) & (df["ber_mean"] <= df["ber_mc_ci_high"])
    out["Errores suficientes"] = df["mc_errors"] >= min_errors
    return out


def analytic_curve(snr_db_min: float, snr_db_max: float, n: int = 200) -> pd.DataFrame:
    """Curva continua Q(√SNR) para dibujar junto a los puntos Monte Carlo."""
    snr_db = np.linspace(snr_db_min, snr_db_max, n)
    ber = metrics.ber_analytic(10.0 ** (snr_db / 10.0))
    return pd.DataFrame({"snr_db": snr_db, "ber": np.asarray(ber, dtype=float)})


# ---------------------------------------------------------------------------
# Ampliaciones para la interfaz nueva (estado nominal, desgloses, planes de ejecución)
# ---------------------------------------------------------------------------

from functools import lru_cache  # noqa: E402

from vlc import channel as _canal  # noqa: E402
from vlc import receiver as _receptor  # noqa: E402
from vlc.environment import EnvState as _EstadoEntorno  # noqa: E402
from vlc.environment import TemperatureProcess as _ProcesoTemperatura  # noqa: E402


@lru_cache(maxsize=None)
def _preset_cacheado(clave: str) -> SimConfig:
    from app.core.presets import list_presets, load_preset

    return load_preset(list_presets()[clave])


def config_preset(clave: str) -> SimConfig:
    """Copia de la configuración completa de un preset (E0..E6), sin Streamlit."""
    return deepcopy(_preset_cacheado(clave))


def beta_nominal(cfg: SimConfig) -> float:
    """β medio del escenario: en modo Beta, su media β_máx·α/(α+b); si no, β configurado."""
    d = cfg.environment.dust
    if d.model == "beta":
        return d.beta_max_per_m * d.alpha / (d.alpha + d.beta_shape)
    return float(d.beta_per_m)


def estado_nominal(cfg: SimConfig) -> _EstadoEntorno:
    """Estado del entorno sin bloqueo y con β medio (base de margen, pérdidas y ruido)."""
    t_j = _ProcesoTemperatura().sample(cfg, None)
    return _EstadoEntorno(beta=beta_nominal(cfg), blocked=False, t_j_c=t_j,
                          t_a_c=cfg.environment.temperature.t_a_c)


def snr_nominal(cfg: SimConfig) -> float:
    """SNR lineal en el estado nominal."""
    env = estado_nominal(cfg)
    return float(_receptor.snr(_canal.gain(cfg, env), cfg, env))


def margen_nominal_db(cfg: SimConfig) -> float | None:
    """Margen nominal = SNR nominal (dB) − γ_th (dB). None si la SNR nominal es 0 (fuera del FOV)."""
    s = snr_nominal(cfg)
    if s <= 0.0:
        return None
    return 10.0 * math.log10(s) - snr_threshold_db(cfg.experiment.ber_target)


def perdidas_nominales(cfg: SimConfig) -> dict:
    """Cascada de pérdidas (dB) en el estado nominal (ver vlc.channel.desglose_ganancia_db)."""
    return _canal.desglose_ganancia_db(cfg, estado_nominal(cfg))


def ruido_nominal(cfg: SimConfig) -> dict[str, float]:
    """Componentes de ruido (A²) en el estado nominal."""
    env = estado_nominal(cfg)
    p_r = float(_canal.gain(cfg, env).P_r)
    return _receptor.componentes_ruido(p_r, cfg, env.t_a_c)


def distribucion_snr(snr_lineal: np.ndarray, umbral_db: float, n_clases: int = 24) -> dict:
    """Histograma de la SNR por realización en dB; las realizaciones con SNR = 0 se cuentan aparte."""
    s = np.asarray(snr_lineal, dtype=float)
    n_total = int(s.size)
    positivas = s[s > 0.0]
    n_cero = n_total - int(positivas.size)
    umbral_lin = 10.0 ** (umbral_db / 10.0)
    bajo_umbral = int(np.count_nonzero(s < umbral_lin))
    if positivas.size:
        db = 10.0 * np.log10(positivas)
        lo, hi = float(db.min()), float(db.max())
        if hi - lo < 1e-9:
            lo, hi = lo - 0.5, hi + 0.5
        conteos, bordes = np.histogram(db, bins=n_clases, range=(lo, hi))
        percentiles = {f"p{q}": float(np.percentile(db, q)) for q in (1, 5, 50, 95)}
    else:
        conteos, bordes, percentiles = np.zeros(0, dtype=int), np.zeros(0), {}
    return {
        "bordes_db": [float(b) for b in bordes],
        "conteos": [int(c) for c in conteos],
        "n_cero": n_cero,
        "n_total": n_total,
        "n_bajo_umbral": bajo_umbral,
        "umbral_db": float(umbral_db),
        "percentiles_db": percentiles,
    }


def distancia_maxima_segura(
    df: pd.DataFrame,
    objetivo: float,
    columna: str = "ber_mean",
    corte_fov_m: float | None = None,
) -> dict:
    """Primer cruce de `columna` por encima de `objetivo` al alejarse del LED (interpolación log10).

    Si el cruce interpolado cae más allá del corte por FOV, se limita al corte (fuera del FOV no
    llega señal, así que no se interpola a través de él).
    Devuelve {'distancia_m': float | None, 'estado': 'cruce' | 'corte_fov' | 'todo_seguro' | 'nada_seguro'}.
    """
    sub = df.sort_values("distance_m")
    d = sub["distance_m"].to_numpy(dtype=float)
    y = np.log10(np.clip(sub[columna].to_numpy(dtype=float), BER_FLOOR, None))
    obj = math.log10(objetivo)
    malos = np.nonzero(y > obj)[0]
    if malos.size == 0:
        return {"distancia_m": None, "estado": "todo_seguro"}
    i = int(malos[0])
    if i == 0:
        return {"distancia_m": None, "estado": "nada_seguro"}
    x0, x1, y0, y1 = d[i - 1], d[i], y[i - 1], y[i]
    frac = (obj - y0) / (y1 - y0) if y1 != y0 else 0.0
    cruce = float(x0 + frac * (x1 - x0))
    if corte_fov_m is not None and x0 <= corte_fov_m < cruce:
        return {"distancia_m": float(corte_fov_m), "estado": "corte_fov"}
    return {"distancia_m": cruce, "estado": "cruce"}


def resumen_configuracion(cfg: SimConfig) -> list[str]:
    """Etiquetas cortas de la configuración (distancia, polvo, FOV, temperatura, bloqueo)."""
    d = cfg.environment.dust
    polvo = "β ~ Beta" if d.model == "beta" else f"β {d.beta_per_m:g} m⁻¹ {DUST_LABELS.get(d.model, d.model)}"
    return [
        f"d {cfg.geometry.distance_m:.2f} m",
        polvo,
        f"FOV {cfg.receiver.fov_deg:.0f}°",
        f"{cfg.environment.temperature.t_a_c:.0f} °C",
        f"p_b {cfg.environment.blockage.p_b:g}",
    ]


DUST_LABELS = {"fixed": "fijo", "lognormal": "lognormal", "beta": "Beta"}

# Campos de la UI que deben coincidir con E5 para marcar el punto del usuario en su mapa
CAMPOS_REGION = ["fov_deg", "dust_model", "sigma_ln", "p_b", "t_a_c", "p_t_w", "i_bg_ma"]


def diferencias_con_region(cfg: SimConfig, modo_polvo: str | None = None) -> list[dict]:
    """Parámetros (además de β y d, que son los ejes) en que el escenario difiere de E5.

    `modo_polvo` ('lognormal' o 'fixed') compara con el mapa E5 calculado en ese modo; por defecto,
    con el modo del preset (lognormal).
    """
    from app.core.params import params_from_config

    ref_cfg = config_preset("E5")
    if modo_polvo is not None:
        ref_cfg.environment.dust.model = modo_polvo
    ref = params_from_config(ref_cfg)
    act = params_from_config(cfg)
    difs = []
    for campo in CAMPOS_REGION:
        a, r = getattr(act, campo), getattr(ref, campo)
        distinto = (abs(a - r) > 1e-9) if isinstance(a, float) else (a != r)
        if campo == "sigma_ln" and act.dust_model != "lognormal":
            distinto = False  # σ_ln solo cuenta en modo lognormal
        if distinto:
            difs.append({"campo": campo, "valor": a, "referencia": r})
    return difs


# --- Desglose E6 por factor (mismo cálculo que run_all.py) ---------------------

E6_CASOS: list[tuple[str, str, float, float, float]] = [
    # (etiqueta del informe, etiqueta de la interfaz, β, p_b, T_a)
    ("E0 Ref. (d=4m, FOV=90°)", "Referencia (d = 4 m, FOV 90°)", 0.0, 0.0, 25.0),
    ("Solo Polvo (d=6m)", "Solo polvo", 0.15, 0.0, 25.0),
    ("Solo Bloqueo (d=6m)", "Solo bloqueo", 0.0, 0.10, 25.0),
    ("Solo Temp. (d=6m)", "Solo temperatura", 0.0, 0.0, 65.0),
    ("E6 Combinado (d=6m)", "Combinado", 0.15, 0.10, 65.0),
]


def configs_desglose_e6(base_e6: SimConfig) -> list[tuple[str, SimConfig]]:
    """Configuraciones de los cinco casos del desglose E6 (referencia, factores y combinado)."""
    out = []
    for informe, _, beta, p_b, t_a in E6_CASOS:
        c = deepcopy(base_e6)
        if informe.startswith("E0"):
            c.geometry.rx_lateral_offset_m = 0.0
        c.environment.dust.beta_per_m = beta
        c.environment.blockage.p_b = p_b
        c.environment.temperature.t_a_c = t_a
        out.append((informe, c))
    return out


# --- Comparación Wi-Fi (malla de la interfaz) ----------------------------------

WIFI_DISTANCIAS: list[float] = [round(4.0 + 0.25 * i, 2) for i in range(21)]


def configs_wifi(base_e2: SimConfig, distancias: list[float] | None = None) -> list[tuple[str, SimConfig]]:
    """VLC con aire limpio y con polvo β = 0.2 (fijo), ambos con Wi-Fi 5 GHz activado."""
    out = []
    for etiqueta, beta in (("limpio", 0.0), ("polvo", 0.2)):
        c = deepcopy(base_e2)
        c.wifi_comparison.enabled = True
        c.environment.dust.model = "fixed"
        c.environment.dust.beta_per_m = beta
        c.experiment.sweep = {"distance_m": list(distancias or WIFI_DISTANCIAS)}
        out.append((etiqueta, c))
    return out


# --- Planes de ejecución (experimentos, región y validación) -------------------

@dataclass(frozen=True)
class CasoPlan:
    """Una llamada a run(): etiqueta del caso, configuración y si incluye Monte Carlo."""

    etiqueta: str
    cfg: SimConfig
    run_mc: bool = False


@dataclass(frozen=True)
class Experimento:
    """Metadatos de un experimento de la interfaz."""

    clave: str
    titulo: str
    factor: str  # geometria | polvo | bloqueo | temperatura | combinado | comparacion
    frase: str
    preset: str
    usa_modo_polvo: bool
    realizaciones_defecto: int


EXPERIMENTOS: dict[str, Experimento] = {
    "E1": Experimento("E1", "BER y outage frente al polvo", "polvo",
                      "A 9 m, muy poco polvo basta para cruzar el umbral de BER.", "E1", True, 1000),
    "E2": Experimento("E2", "BER frente a la distancia", "geometria",
                      "El polvo recorta el alcance útil del enlace.", "E2", True, 300),
    "E3": Experimento("E3", "Outage frente al bloqueo", "bloqueo",
                      "El outage crece igual que la probabilidad de bloqueo.", "E3", False, 2000),
    "E4": Experimento("E4", "Efecto de la temperatura", "temperatura",
                      "El calor resta poco: solo importa cerca de la transición.", "E4", False, 500),
    "E5": Experimento("E5", "Región operativa polvo × distancia", "polvo",
                      "Dónde funciona el enlace según el polvo y la distancia.", "E5", True, 200),
    "E6": Experimento("E6", "Desglose por factor", "combinado",
                      "Qué factor pesa más cuando se combinan polvo, bloqueo y calor.", "E6", False, 2000),
    "WIFI": Experimento("WIFI", "Comparación con Wi-Fi 5 GHz", "comparacion",
                        "VLC frente a Wi-Fi a 1 Mb/s, con las limitaciones del modelo RF.", "E2", False, 1000),
}

MODOS_POLVO: list[str] = ["lognormal", "fixed"]
BITS_VALIDACION: list[int] = [100_000, 1_000_000, 3_000_000]


def plan_experimento(
    clave: str,
    modo_polvo: str | None = None,
    realizaciones: int | None = None,
    semilla: int = 42,
) -> list[CasoPlan]:
    """Llamadas a run() que reproducen un experimento de la interfaz."""
    exp = EXPERIMENTOS[clave]
    n = int(realizaciones or exp.realizaciones_defecto)
    base = config_preset(exp.preset)
    if clave in ("E1", "E2", "E3", "E5"):
        modo = (modo_polvo or "lognormal") if exp.usa_modo_polvo else None
        cfg = prepare_sweep_config(base, SWEEPS[clave], n, dust_model=modo, seed=semilla)
        return [CasoPlan(modo or "", cfg)]
    if clave == "E4":
        spec = SWEEPS["E4"]
        return [
            CasoPlan("referencia", prepare_sweep_config(base, spec, n, seed=semilla)),
            CasoPlan("transicion", prepare_sweep_config(e4_sensitivity_config(base), spec, n, seed=semilla)),
        ]
    if clave == "E6":
        out = []
        for etiqueta, c in configs_desglose_e6(base):
            c.experiment.n_realizations = n
            c.experiment.seed = int(semilla)
            out.append(CasoPlan(etiqueta, c))
        return out
    if clave == "WIFI":
        out = []
        for etiqueta, c in configs_wifi(base):
            c.experiment.n_realizations = n
            c.experiment.seed = int(semilla)
            out.append(CasoPlan(etiqueta, c))
        return out
    raise KeyError(f"Experimento desconocido: {clave}")


def plan_validacion(n_bits: int, semilla: int = 42) -> list[CasoPlan]:
    """Validación Monte Carlo (escenario E1 con β fijo), igual que run_all.py."""
    return [CasoPlan("mc", mc_validation_config(config_preset("E1"), n_bits=n_bits, seed=semilla), run_mc=True)]


def plan_region(cfg: SimConfig, realizaciones: int = 200) -> list[CasoPlan]:
    """Mapa β × d (malla de E5) para el escenario del usuario, conservando el resto de parámetros.

    El modo Beta no admite este mapa: su β medio lo fija β_máx, no β, así que el eje β no cambiaría nada.
    """
    if cfg.environment.dust.model == "beta":
        raise ValueError("El mapa β × d no admite el modo de polvo Beta: su β medio lo fija β_máx, no β. "
                         "Usa lognormal o fijo.")
    return [CasoPlan("mi_escenario", with_sweep(cfg, SWEEPS["E5"].sweep, realizaciones))]


def puntos_del_plan(plan: list[CasoPlan]) -> int:
    """Número total de puntos (filas) que producirá el plan."""
    total = 0
    for caso in plan:
        n = 1
        for vals in (caso.cfg.experiment.sweep or {}).values():
            n *= len(vals)
        total += n
    return total


def ejecutar_plan(plan: list[CasoPlan], runner: Runner = run, al_progresar=None) -> pd.DataFrame:
    """Ejecuta el plan; con varios casos añade la columna 'case'. Progreso acumulado entre casos."""
    total = puntos_del_plan(plan)
    hechos = 0
    tablas = []
    for caso in plan:
        base_hechos = hechos

        def _progreso(completados: int, _total: int, _b: int = base_hechos):
            return None if al_progresar is None else al_progresar(_b + completados, total)

        kwargs = {"run_mc": caso.run_mc}
        if al_progresar is not None:
            kwargs["al_progresar"] = _progreso
        df = runner(caso.cfg, **kwargs)
        hechos += len(df)
        if len(plan) > 1:
            df["case"] = caso.etiqueta
        tablas.append(df)
    return pd.concat(tablas, ignore_index=True)
