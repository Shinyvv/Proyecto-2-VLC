"""Parámetros de la interfaz, conversión a SimConfig, validación y exportación YAML."""

from __future__ import annotations

from copy import deepcopy
from dataclasses import asdict, dataclass, replace
import math
from typing import Literal

import yaml

from vlc.config import SimConfig, from_dict
from vlc.receiver import effective_i_bg

Level = Literal["error", "warning", "info"]
Categoria = Literal["limite_fisico", "comportamiento_modelo", "precision_estadistica"]
# Comportamientos no intuitivos que la interfaz explica con su tarjeta junto al dato afectado
Comportamiento = Literal["polvo_fijo", "bloqueo", "fov"]

DUST_MODES: dict[str, str] = {
    "fixed": "Fijo",
    "lognormal": "Lognormal",
    "beta": "Beta",
}

# Rangos de los controles de la barra lateral (también usados en la validación)
RANGES: dict[str, tuple[float, float]] = {
    "beta_per_m": (0.0, 1.5),
    "sigma_ln": (0.0, 1.0),
    "beta_max_per_m": (0.05, 3.0),
    "p_b": (0.0, 1.0),
    "t_a_c": (-10.0, 85.0),
    "fov_deg": (10.0, 90.0),
    "p_t_w": (0.1, 5.0),
    "i_bg_ma": (0.0, 10.0),
    "n_realizations": (50, 5000),
}


@dataclass(frozen=True)
class UIParams:
    """Valores de los controles de la barra lateral (unidades de la UI)."""

    beta_per_m: float = 0.0
    dust_model: str = "fixed"
    sigma_ln: float = 0.35
    beta_max_per_m: float = 1.5
    p_b: float = 0.0
    t_a_c: float = 25.0
    fov_deg: float = 60.0
    lateral_offset_m: float = 0.0
    p_t_w: float = 1.0
    i_bg_ma: float = 1.0
    n_realizations: int = 1000
    seed: int = 42

    def with_distance(self, cfg: SimConfig, distance_m: float) -> "UIParams":
        """Copia con el desplazamiento lateral que produce la distancia pedida."""
        return replace(self, lateral_offset_m=cfg.geometry.lateral_offset_for_distance(distance_m))


@dataclass(frozen=True)
class Issue:
    """Mensaje de validación para mostrar en la UI."""

    level: Level
    message: str
    campo: str | None = None  # campo de UIParams que provoca el aviso
    categoria: Categoria | None = None
    comportamiento: Comportamiento | None = None


def params_from_config(cfg: SimConfig) -> UIParams:
    """Extrae los parámetros de la UI desde una configuración (p. ej., un preset)."""
    dust = cfg.environment.dust
    return UIParams(
        beta_per_m=float(dust.beta_per_m),
        dust_model=dust.model,
        sigma_ln=float(dust.sigma_ln) if dust.sigma_ln > 0 else 0.35,
        beta_max_per_m=float(dust.beta_max_per_m),
        p_b=float(cfg.environment.blockage.p_b),
        t_a_c=float(cfg.environment.temperature.t_a_c),
        fov_deg=float(cfg.receiver.fov_deg),
        lateral_offset_m=float(cfg.geometry.rx_lateral_offset_m),
        p_t_w=float(cfg.transmitter.p_t_25_w),
        i_bg_ma=float(cfg.receiver.i_bg_a) * 1e3,
        n_realizations=int(cfg.experiment.n_realizations),
        seed=int(cfg.experiment.seed),
    )


def apply_params(base: SimConfig, p: UIParams, keep_sweep: bool = False) -> SimConfig:
    """Devuelve una copia de `base` con los parámetros de la UI aplicados (sin validar)."""
    cfg = deepcopy(base)
    dust = cfg.environment.dust
    dust.model = p.dust_model
    dust.beta_per_m = float(p.beta_per_m)
    dust.sigma_ln = float(p.sigma_ln)
    dust.beta_max_per_m = float(p.beta_max_per_m)
    cfg.environment.blockage.p_b = float(p.p_b)
    cfg.environment.temperature.t_a_c = float(p.t_a_c)
    cfg.receiver.fov_deg = float(p.fov_deg)
    cfg.receiver.i_bg_a = float(p.i_bg_ma) * 1e-3
    cfg.transmitter.p_t_25_w = float(p.p_t_w)
    cfg.geometry.rx_lateral_offset_m = float(p.lateral_offset_m)
    cfg.experiment.n_realizations = int(p.n_realizations)
    cfg.experiment.seed = int(p.seed)
    if not keep_sweep:
        cfg.experiment.sweep = {}
    return cfg


def beta_mode_mean(cfg: SimConfig) -> float:
    """Media de β en el modo 'beta': beta_max * alpha / (alpha + beta_shape)."""
    d = cfg.environment.dust
    return d.beta_max_per_m * d.alpha / (d.alpha + d.beta_shape)


def incidence_angle_deg(cfg: SimConfig) -> float:
    """Ángulo entre la vertical y el rayo LED-PD (= phi = psi con normales paralelas)."""
    g = cfg.geometry
    return math.degrees(math.atan2(g.rx_lateral_offset_m, g.vertical_separation_m))


def validate_params(cfg: SimConfig) -> list[Issue]:
    """Revisa rangos físicos y devuelve mensajes claros (nunca lanza excepciones)."""
    issues: list[Issue] = []
    try:
        cfg.validate()
    except ValueError as exc:
        issues.append(Issue("error", f"Configuración inválida: {exc}.", None, "limite_fisico"))
        return issues

    g = cfg.geometry
    rx = cfg.receiver
    env = cfg.environment
    half_room = 0.5 * g.room_length_m
    angle = incidence_angle_deg(cfg)

    if g.rx_lateral_offset_m > half_room + 1e-9:
        issues.append(Issue(
            "warning",
            f"El receptor ({g.rx_lateral_offset_m:.1f} m del LED) queda fuera de la nave "
            f"dibujada (±{half_room:.0f} m alrededor del LED).",
            "lateral_offset_m", "limite_fisico",
        ))
    if angle > rx.fov_deg:
        issues.append(Issue(
            "warning",
            f"El LED queda fuera del campo de visión: ángulo de incidencia {angle:.1f}° > "
            f"FOV {rx.fov_deg:.0f}°. La potencia recibida es 0 y la BER vale 0.5. "
            "Aumenta el FOV o acerca el receptor.",
            "lateral_offset_m", "limite_fisico",
        ))
    elif angle > cfg.transmitter.half_angle_deg:
        issues.append(Issue(
            "info",
            f"El receptor está fuera del cono de media potencia del LED "
            f"({angle:.1f}° > {cfg.transmitter.half_angle_deg:.0f}°): recibe menos de la mitad "
            "de la intensidad del eje.",
            "lateral_offset_m", "comportamiento_modelo",
        ))
    if env.dust.beta_per_m > 1.0 and env.dust.model != "beta":
        issues.append(Issue(
            "warning",
            f"β = {env.dust.beta_per_m:.2f} m⁻¹ es extremo (visibilidad de pocos metros); "
            "los experimentos usan β ≤ 0.5 m⁻¹.",
            "beta_per_m", "limite_fisico",
        ))
    if env.dust.model == "fixed" and env.dust.beta_per_m > 0:
        issues.append(Issue(
            "info",
            "Con polvo **fijo** todas las realizaciones son iguales: el outage solo puede valer 0 o 1. "
            "Usa *lognormal* o *beta* para ver una probabilidad de interrupción gradual.",
            "dust_model", "comportamiento_modelo", "polvo_fijo",
        ))
    if env.dust.model == "lognormal" and env.dust.sigma_ln == 0:
        issues.append(Issue("info", "Lognormal con σ_ln = 0 equivale al modo fijo.", "sigma_ln", "comportamiento_modelo"))
    if env.blockage.p_b > 0:
        issues.append(Issue(
            "info",
            f"Con bloqueo, la BER promedio vale ≈ 0.5 · p_b = {0.5 * env.blockage.p_b:.3f} por "
            "construcción (BER = 0.5 mientras está bloqueado). Para el bloqueo, la métrica "
            "informativa es el **outage**.",
            "p_b", "comportamiento_modelo", "bloqueo",
        ))
    if env.temperature.t_a_c > 70.0 or env.temperature.t_a_c < 25.0:
        issues.append(Issue(
            "info",
            f"T_a = {env.temperature.t_a_c:.0f} °C está fuera del rango estudiado en E4 (25–70 °C); "
            "el modelo térmico lineal es solo orientativo allí.",
            "t_a_c", "comportamiento_modelo",
        ))
    if cfg.experiment.n_realizations < 200:
        issues.append(Issue(
            "info",
            f"Con {cfg.experiment.n_realizations} realizaciones el intervalo de confianza del "
            "outage es ancho; usa ≥ 500 para conclusiones.",
            "n_realizations", "precision_estadistica",
        ))
    if rx.scale_i_bg_with_fov and rx.fov_deg != rx.fov_ref_deg:
        issues.append(Issue(
            "info",
            f"I_bg efectiva = {effective_i_bg(cfg) * 1e3:.2f} mA (escalada por (sin FOV / sin "
            f"{rx.fov_ref_deg:.0f}°)²).",
            "i_bg_ma", "comportamiento_modelo", "fov",
        ))
    return issues


def has_errors(issues: list[Issue]) -> bool:
    """True si algún mensaje es de nivel 'error'."""
    return any(i.level == "error" for i in issues)


def config_to_yaml(cfg: SimConfig) -> str:
    """Serializa la configuración completa a YAML (cargable con vlc.config.load_config)."""
    data = cfg.to_dict()
    data["experiment"]["sweep"] = dict(data["experiment"].get("sweep") or {})
    header = "# Configuración exportada desde la app VLC (cargable con vlc.config.load_config)\n"
    return header + yaml.safe_dump(data, sort_keys=False, allow_unicode=True)


def config_from_yaml(text: str) -> SimConfig:
    """Inverso de config_to_yaml (útil para pruebas)."""
    data = yaml.safe_load(text) or {}
    return from_dict(data)


def params_dict(p: UIParams) -> dict[str, float | int | str]:
    """Diccionario plano de parámetros (para tablas y CSV)."""
    return asdict(p)
