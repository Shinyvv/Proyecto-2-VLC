"""Módulo receptor: fotodetector, ruido shot y térmico, SNR y decisión OOK por umbral."""

from __future__ import annotations

import numpy as np

from vlc.channel import ChannelOut
from vlc.config import SimConfig
from vlc.environment.base import EnvState

Q_ELECTRON = 1.602176634e-19  # C
K_BOLTZMANN = 1.380649e-23    # J/K


def effective_i_bg(cfg: SimConfig) -> float:
    """Escala I_bg con el ángulo sólido proyectado sin^2(FOV) si está habilitado."""
    rx = cfg.receiver
    if not rx.scale_i_bg_with_fov:
        return float(rx.i_bg_a)
    sin_fov = np.sin(np.radians(rx.fov_deg))
    sin_ref = np.sin(np.radians(rx.fov_ref_deg))
    return float(rx.i_bg_a * ((sin_fov / sin_ref) ** 2))


def noise_variance(
    p_r: float | np.ndarray,
    cfg: SimConfig,
    t_a_c: float | None = None,
) -> tuple[float | np.ndarray, float, float | np.ndarray]:
    """Retorna (sigma2_shot, sigma2_th, sigma2_total) en A^2."""
    rx = cfg.receiver
    t_c = cfg.environment.temperature.t_a_c if t_a_c is None else t_a_c
    t_rx_k = t_c + 273.15

    b = rx.noise_bandwidth_hz
    i_bg = effective_i_bg(cfg)
    sigma2_shot = 2.0 * Q_ELECTRON * (rx.responsivity_a_per_w * p_r + i_bg) * b
    sigma2_th = 4.0 * K_BOLTZMANN * t_rx_k * b / rx.r_f_ohm
    sigma2_total = sigma2_shot + sigma2_th
    return sigma2_shot, sigma2_th, sigma2_total


def snr(channel_out: ChannelOut, cfg: SimConfig, env_state: EnvState) -> float | np.ndarray:
    """Calcula SNR eléctrica = (R * P_r)^2 / sigma^2."""
    rx = cfg.receiver
    i_s = rx.responsivity_a_per_w * channel_out.P_r
    _, _, sigma2 = noise_variance(channel_out.P_r, cfg, env_state.t_a_c)
    val = (i_s ** 2) / sigma2
    return float(val) if np.ndim(val) == 0 else val


def detect_ook(
    tx_bits: np.ndarray,
    p_r_avg: float,
    sigma2: float,
    responsivity: float,
    rng: np.random.Generator,
) -> np.ndarray:
    """Simula recepción OOK-NRZ con ruido gaussiano y decisión por umbral I_1 / 2."""
    i_1 = 2.0 * responsivity * p_r_avg
    threshold = 0.5 * i_1  # = responsivity * p_r_avg
    tx_current = tx_bits.astype(np.float64) * i_1
    noise = rng.normal(0.0, np.sqrt(sigma2), size=tx_bits.shape)
    rx_current = tx_current + noise
    return (rx_current >= threshold).astype(np.int8)


def componentes_ruido(
    p_r: float,
    cfg: SimConfig,
    t_a_c: float | None = None,
) -> dict[str, float]:
    """Desglose de la varianza de ruido (A^2): shot de señal, shot de luz ambiental y térmico.

    La suma de las tres componentes es igual a `noise_variance(p_r, cfg, t_a_c)[2]`.
    """
    rx = cfg.receiver
    t_c = cfg.environment.temperature.t_a_c if t_a_c is None else t_a_c
    b = rx.noise_bandwidth_hz
    shot_senal = 2.0 * Q_ELECTRON * rx.responsivity_a_per_w * float(p_r) * b
    shot_fondo = 2.0 * Q_ELECTRON * effective_i_bg(cfg) * b
    termico = 4.0 * K_BOLTZMANN * (t_c + 273.15) * b / rx.r_f_ohm
    return {
        "shot_senal": float(shot_senal),
        "shot_fondo": float(shot_fondo),
        "termico": float(termico),
        "total": float(shot_senal + shot_fondo + termico),
    }
