"""Módulo transmisor: generación de bits, modulación OOK-NRZ y modelo LED Lambertiano."""

from __future__ import annotations

import math
import numpy as np

from vlc.config import SimConfig


def lambertian_order(half_angle_deg: float) -> float:
    """Calcula el orden Lambertiano m = -ln(2) / ln(cos(Phi_1/2))."""
    half_angle_rad = math.radians(half_angle_deg)
    cos_half = math.cos(half_angle_rad)
    if cos_half <= 0.0 or cos_half >= 1.0:
        raise ValueError("half_angle_deg debe producir 0 < cos(Phi_1/2) < 1")
    return -math.log(2.0) / math.log(cos_half)


def led_optical_power(cfg: SimConfig, t_j_c: float) -> float:
    """Potencia óptica promedio P_t(T_j) = P_t,25 * [1 - k_T * (T_j - 25)]."""
    tx = cfg.transmitter
    factor = 1.0 - tx.k_t_per_k * (t_j_c - 25.0)
    return float(tx.p_t_25_w * max(0.0, factor))


def generate_bits(n_bits: int, rng: np.random.Generator) -> np.ndarray:
    """Genera bits i.i.d. equiprobables en {0, 1}."""
    return rng.integers(0, 2, size=n_bits, dtype=np.int8)


def modulate_ook(bits: np.ndarray, p_t_avg: float) -> np.ndarray:
    """Modula bits en OOK-NRZ con potencia óptica promedio p_t_avg (0 y 2*p_t_avg)."""
    return bits.astype(np.float64) * (2.0 * p_t_avg)
