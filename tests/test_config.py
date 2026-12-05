"""Pruebas de carga y validación de configuración."""

from pathlib import Path
import math
import pytest

from vlc.config import load_config


ROOT = Path(__file__).resolve().parents[1]


def test_load_base_yaml():
    cfg = load_config(ROOT / "config" / "base.yaml")
    assert cfg.experiment.name == "e0_baseline"
    assert math.isclose(cfg.geometry.distance_m, 4.0)
    assert cfg.transmitter.p_t_25_w == 1.0
    assert cfg.receiver.area_m2 == 1e-4
    assert cfg.environment.dust.beta_per_m == 0.0
    assert cfg.environment.blockage.p_b == 0.0
    assert cfg.environment.temperature.t_a_c == 25.0


@pytest.mark.parametrize(
    "filename",
    [
        "e0_baseline.yaml",
        "e1_dust.yaml",
        "e2_distance.yaml",
        "e3_blockage.yaml",
        "e4_temperature.yaml",
        "e5_dust_distance.yaml",
        "e6_combined.yaml",
    ],
)
def test_load_experiment_yamls(filename):
    cfg = load_config(ROOT / "config" / "experiments" / filename)
    assert cfg.experiment.name
