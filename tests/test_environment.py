"""Pruebas unitarias para los procesos ambientales."""

import math
import numpy as np

from vlc.config import load_config
from vlc.environment import BlockageProcess, DustProcess, TemperatureProcess


def test_blockage_frequency_converges_to_p_b():
    cfg = load_config("config/base.yaml")
    cfg.environment.blockage.p_b = 0.2
    proc = BlockageProcess()
    rng = np.random.default_rng(101)
    n = 10_000
    blocked_count = sum(1 for _ in range(n) if proc.sample(cfg, rng))
    freq = blocked_count / n
    assert abs(freq - 0.2) < 0.02


def test_dust_models():
    cfg = load_config("config/base.yaml")
    proc = DustProcess()
    rng = np.random.default_rng(7)

    cfg.environment.dust.model = "fixed"
    cfg.environment.dust.beta_per_m = 0.45
    assert math.isclose(proc.sample(cfg, rng), 0.45)

    cfg.environment.dust.model = "lognormal"
    cfg.environment.dust.sigma_ln = 0.3
    samples = [proc.sample(cfg, rng) for _ in range(2000)]
    assert all(s > 0.0 for s in samples)
    assert abs(np.mean(samples) - 0.45) < 0.05

    cfg.environment.dust.model = "beta"
    samples_b = [proc.sample(cfg, rng) for _ in range(500)]
    assert all(0.0 <= s <= cfg.environment.dust.beta_max_per_m for s in samples_b)


def test_temperature_junction():
    cfg = load_config("config/base.yaml")
    cfg.environment.temperature.t_a_c = 50.0
    cfg.transmitter.r_th_k_per_w = 20.0
    cfg.transmitter.p_disip_w = 3.0
    proc = TemperatureProcess()
    rng = np.random.default_rng(0)
    assert math.isclose(proc.sample(cfg, rng), 110.0)
