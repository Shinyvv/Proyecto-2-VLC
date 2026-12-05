"""Pruebas unitarias para métricas y validación cruzada Monte Carlo vs analítica."""

import math
import numpy as np

from vlc.metrics import (
    ber_analytic,
    ber_montecarlo,
    outage_probability,
    q_func,
    snr_threshold_for_ber,
)


def test_q_func_and_ber_monotonicity():
    assert math.isclose(q_func(0.0), 0.5, rel_tol=1e-12)
    snrs = np.array([0.0, 1.0, 4.0, 9.0, 16.0])
    bers = ber_analytic(snrs)
    assert np.all((bers >= 0.0) & (bers <= 0.5))
    assert np.all(np.diff(bers) < 0.0)


def test_snr_threshold_for_ber_inverse():
    gamma_th = snr_threshold_for_ber(1e-3)
    assert math.isclose(ber_analytic(gamma_th), 1e-3, rel_tol=1e-9)


def test_montecarlo_matches_analytic_within_ci():
    # Elegimos SNR moderada (~8 dB -> SNR ~ 6.31 -> BER ~ 6e-3) para tener muchos errores en 100k bits
    rng = np.random.default_rng(2025)
    responsivity = 0.53
    p_r = 1e-5
    snr_target = 6.31
    sigma2 = ((responsivity * p_r) ** 2) / snr_target

    ber_theo = ber_analytic(snr_target)
    ber_mc, n_err, (ci_lo, ci_hi) = ber_montecarlo(
        p_r_avg=p_r,
        sigma2=sigma2,
        responsivity=responsivity,
        n_bits=100_000,
        rng=rng,
    )
    assert n_err >= 100
    assert ci_lo <= ber_theo <= ci_hi
    assert abs(ber_mc - ber_theo) / ber_theo < 0.15


def test_outage_probability():
    snrs = np.array([1.0, 5.0, 10.0, 20.0])
    p_out, _ = outage_probability(snrs, snr_th=8.0)
    assert math.isclose(p_out, 0.5)
