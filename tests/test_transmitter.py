"""Pruebas unitarias para el módulo transmisor."""

import math
import numpy as np
import pytest

from vlc.config import load_config
from vlc.transmitter import generate_bits, lambertian_order, led_optical_power, modulate_ook


def test_lambertian_order_60_deg():
    # Para Phi_1/2 = 60 deg, cos(60) = 0.5 => m = -ln(2)/ln(0.5) = 1.0
    assert math.isclose(lambertian_order(60.0), 1.0, rel_tol=1e-9)


def test_led_optical_power_at_25_and_hot():
    cfg = load_config("config/base.yaml")
    assert math.isclose(led_optical_power(cfg, 25.0), cfg.transmitter.p_t_25_w)
    assert led_optical_power(cfg, 85.0) < cfg.transmitter.p_t_25_w


def test_generate_bits_and_modulate_ook():
    rng = np.random.default_rng(123)
    bits = generate_bits(10_000, rng)
    assert set(np.unique(bits)).issubset({0, 1})
    assert 0.45 < bits.mean() < 0.55

    p_tx = modulate_ook(bits, p_t_avg=1.0)
    assert math.isclose(p_tx.mean(), 1.0, abs_tol=0.1)
