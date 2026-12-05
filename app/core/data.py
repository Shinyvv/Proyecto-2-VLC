"""Preparación de datos para las pestañas: todo pasa por vlc.simulation.run.

Cada función recibe un `runner` (por defecto `vlc.simulation.run`) para poder inyectar
una versión con caché desde Streamlit y probar sin la UI.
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
