"""Métricas del sistema VLC: BER semianalítica, Monte Carlo, intervalos y outage."""

from __future__ import annotations

import numpy as np
from scipy.special import erfc, erfcinv

from vlc.receiver import detect_ook


def q_func(x: float | np.ndarray) -> float | np.ndarray:
    """Función Q(x) = 0.5 * erfc(x / sqrt(2))."""
    res = 0.5 * erfc(np.asarray(x, dtype=np.float64) / np.sqrt(2.0))
    return float(res) if np.ndim(res) == 0 else res


def ber_analytic(snr: float | np.ndarray) -> float | np.ndarray:
    """BER teórica para OOK-NRZ: Q(sqrt(SNR))."""
    snr_arr = np.maximum(np.asarray(snr, dtype=np.float64), 0.0)
    return q_func(np.sqrt(snr_arr))


def snr_threshold_for_ber(ber_target: float) -> float:
    """Umbral de SNR gamma_th tal que Q(sqrt(gamma_th)) == ber_target."""
    if not (0.0 < ber_target < 0.5):
        raise ValueError("ber_target debe estar en (0, 0.5)")
    x = np.sqrt(2.0) * erfcinv(2.0 * ber_target)
    return float(x ** 2)


def wilson_ci(successes: int, n_trials: int, z: float = 1.96) -> tuple[float, float]:
    """Intervalo de confianza de Wilson (95% por defecto) para una proporción."""
    if n_trials <= 0:
        return 0.0, 0.0
    p_hat = successes / n_trials
    denom = 1.0 + (z ** 2) / n_trials
    center = (p_hat + (z ** 2) / (2.0 * n_trials)) / denom
    half = (z * np.sqrt((p_hat * (1.0 - p_hat) + (z ** 2) / (4.0 * n_trials)) / n_trials)) / denom
    return float(max(0.0, center - half)), float(min(1.0, center + half))


def ber_montecarlo(
    p_r_avg: float,
    sigma2: float,
    responsivity: float,
    n_bits: int,
    rng: np.random.Generator,
) -> tuple[float, int, tuple[float, float]]:
    """Estima BER bit a bit por Monte Carlo y retorna (ber, n_errors, ic_95)."""
    tx_bits = rng.integers(0, 2, size=n_bits, dtype=np.int8)
    rx_bits = detect_ook(tx_bits, p_r_avg, sigma2, responsivity, rng)
    n_errors = int(np.count_nonzero(tx_bits != rx_bits))
    ber = n_errors / n_bits
    ci = wilson_ci(n_errors, n_bits)
    return ber, n_errors, ci


def outage_probability(
    snr_samples: np.ndarray,
    snr_th: float,
) -> tuple[float, tuple[float, float]]:
    """Probabilidad de interrupción P(SNR < gamma_th) e IC 95% de Wilson."""
    samples = np.asarray(snr_samples, dtype=np.float64)
    n_out = int(np.count_nonzero(samples < snr_th))
    n_tot = int(samples.size)
    p_out = n_out / n_tot if n_tot > 0 else 0.0
    return float(p_out), wilson_ci(n_out, n_tot)
