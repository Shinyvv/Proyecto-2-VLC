"""Módulo opcional de comparación parcial con Wi-Fi de 5 GHz (R13 / Perahia & Stacey)."""

from __future__ import annotations

import math
import numpy as np

from vlc.config import SimConfig
from vlc.metrics import outage_probability, q_func
from scipy.special import erfcinv


def fspl_db(d_m: float, freq_hz: float) -> float:
    """Pérdida en espacio libre: 20 log10(d) + 20 log10(f_c) - 147.55."""
    return 20.0 * math.log10(d_m) + 20.0 * math.log10(freq_hz) - 147.55


def wifi_path_loss_db(d_m: float, freq_hz: float, d_bp: float = 5.0, post_exp: float = 3.5) -> float:
    """Modelo de pérdida en dos pendientes con punto de quiebre d_bp (5 m en R13)."""
    if d_m <= d_bp:
        return fspl_db(d_m, freq_hz)
    return fspl_db(d_bp, freq_hz) + (10.0 * post_exp) * math.log10(d_m / d_bp)


def bpsk_snr_threshold(ber_target: float) -> float:
    """Umbral de SNR lineal para BPSK: Q(sqrt(2*SNR)) = ber_target."""
    x = math.sqrt(2.0) * erfcinv(2.0 * ber_target)
    return float((x ** 2) / 2.0)


def evaluate_wifi(cfg: SimConfig, rng: np.random.Generator) -> dict[str, float]:
    """Evalúa BER y outage promedio de Wi-Fi 5 GHz (BPSK en AWGN + shadowing + bloqueo RF)."""
    w = cfg.wifi_comparison
    d = cfg.geometry.distance_m
    pl_db = wifi_path_loss_db(d, w.freq_hz, w.breakpoint_m, w.post_bp_exponent)
    noise_dbm = w.noise_psd_dbm_per_hz + 10.0 * math.log10(w.bandwidth_hz)

    n = cfg.experiment.n_realizations
    shadowing = rng.normal(0.0, w.shadowing_std_db, size=n)
    blocked = rng.random(size=n) < cfg.environment.blockage.p_b
    block_loss = np.where(blocked, w.blockage_loss_db, 0.0)

    snr_db = w.tx_power_dbm - pl_db - shadowing - block_loss - noise_dbm
    snr_lin = 10.0 ** (snr_db / 10.0)
    ber = q_func(np.sqrt(2.0 * snr_lin))

    gamma_th = bpsk_snr_threshold(cfg.experiment.ber_target)
    p_out, (out_lo, out_hi) = outage_probability(snr_lin, gamma_th)

    return {
        "wifi_path_loss_db": float(pl_db),
        "wifi_snr_db_mean": float(np.mean(snr_db)),
        "wifi_ber_mean": float(np.mean(ber)),
        "wifi_outage_prob": float(p_out),
        "wifi_outage_ci_low": float(out_lo),
        "wifi_outage_ci_high": float(out_hi),
    }
