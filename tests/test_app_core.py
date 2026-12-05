"""Pruebas de la lógica de la app (geometría, parámetros y preparación de datos), sin la UI."""

from copy import deepcopy
import math

import numpy as np
import pandas as pd
import pytest

from vlc.config import load_config
from vlc.simulation import run

from app.core import data
from app.core.geometry import Box, cone_polygon, dust_visual, ray_to_box, scene_geometry
from app.core.params import (
    UIParams, apply_params, config_from_yaml, config_to_yaml, has_errors, params_from_config, validate_params,
)
from app.core.presets import list_presets, load_preset


@pytest.fixture
def base():
    return load_config("config/base.yaml")


# --- Geometría -----------------------------------------------------------------

def test_vertical_separation_comes_from_config(base):
    assert math.isclose(base.geometry.vertical_separation_m, 4.0)
    base.geometry.rx_height_m = 2.0
    assert math.isclose(base.geometry.vertical_separation_m, 3.0)
    # d = 5 con dz = 3 => x = 4 (no depende de un 16.0 fijo)
    assert math.isclose(base.geometry.lateral_offset_for_distance(5.0), 4.0)


def test_lateral_offset_rejects_distance_below_dz(base):
    with pytest.raises(ValueError):
        base.geometry.lateral_offset_for_distance(3.0)


def test_scene_geometry_on_axis_and_off_axis(base):
    geo = scene_geometry(base)
    assert math.isclose(geo.distance_m, 4.0)
    assert math.isclose(geo.phi_deg, 0.0, abs_tol=1e-9)
    assert geo.in_fov and geo.in_half_power_cone

    base.geometry.rx_lateral_offset_m = 4.0  # 45°
    geo = scene_geometry(base)
    assert math.isclose(geo.psi_deg, 45.0, rel_tol=1e-9)
    assert math.isclose(geo.distance_m, math.hypot(4.0, 4.0))

    base.geometry.rx_lateral_offset_m = 10.0  # 68.2° > FOV 60°
    assert not scene_geometry(base).in_fov


def test_scene_radii(base):
    geo = scene_geometry(base)
    assert math.isclose(geo.half_power_radius_m, 4.0 * math.tan(math.radians(60.0)))
    base.receiver.fov_deg = 90.0
    assert math.isinf(scene_geometry(base).fov_radius_m)


def test_ray_and_cone_stay_inside_room():
    box = Box(-10.0, 10.0, 0.0, 5.0)
    assert ray_to_box((0.0, 5.0), 0.0, box, downward=True) == pytest.approx((0.0, 0.0))
    x, z = ray_to_box((0.0, 1.0), 90.0, box, downward=False)
    assert x == pytest.approx(10.0) and z == pytest.approx(1.0)
    xs, zs = cone_polygon((0.0, 5.0), 60.0, box, downward=True)
    assert min(xs) >= box.xmin - 1e-9 and max(xs) <= box.xmax + 1e-9
    assert min(zs) >= box.zmin - 1e-9 and max(zs) <= box.zmax + 1e-9


def test_dust_visual_grows_with_beta():
    assert dust_visual(0.0) == (0, 0.0)
    n1, o1 = dust_visual(0.05)
    n2, o2 = dust_visual(0.3)
    assert n2 > n1 > 0 and o2 > o1 > 0


# --- Parámetros, validación y YAML ----------------------------------------------

def test_params_roundtrip(base):
    p = UIParams(beta_per_m=0.12, dust_model="lognormal", sigma_ln=0.35, p_b=0.1, t_a_c=40.0,
                 fov_deg=75.0, lateral_offset_m=3.0, p_t_w=1.5, i_bg_ma=2.0, n_realizations=500, seed=7)
    cfg = apply_params(base, p)
    assert params_from_config(cfg) == p
    assert cfg.receiver.i_bg_a == pytest.approx(2e-3)
    assert base.environment.dust.beta_per_m == 0.0  # la plantilla no se modifica


def test_with_distance(base):
    p = UIParams().with_distance(base, 5.0)
    assert apply_params(base, p).geometry.distance_m == pytest.approx(5.0)


def test_yaml_export_roundtrip(base):
    cfg = apply_params(base, UIParams(beta_per_m=0.2, dust_model="lognormal", fov_deg=90.0))
    back = config_from_yaml(config_to_yaml(cfg))
    assert back.to_dict() == cfg.to_dict()


def test_validation_messages_never_raise(base):
    cfg = apply_params(base, UIParams(p_b=0.2, beta_per_m=0.1, dust_model="fixed"))
    issues = validate_params(cfg)
    text = " ".join(i.message for i in issues)
    assert "outage" in text and "0.5 · p_b" in text and not has_errors(issues)

    cfg = apply_params(base, UIParams(fov_deg=30.0, lateral_offset_m=5.0))
    assert any(i.level == "warning" and "FOV" in i.message for i in validate_params(cfg))

    bad = deepcopy(base)
    bad.environment.blockage.p_b = 1.5
    assert has_errors(validate_params(bad))


def test_presets_cover_e0_to_e6():
    presets = list_presets()
    assert list(presets) == [f"E{i}" for i in range(7)]
    assert "beta_per_m" in presets["E1"].sweep
    assert load_preset(presets["E6"]).environment.blockage.p_b == pytest.approx(0.10)


# --- Preparación de datos --------------------------------------------------------

def test_mask_saturated_snr_and_clip():
    df = pd.DataFrame({"snr_db_mean": [10.0, -5.0, -np.inf], "ber_mean": [1e-4, 0.4999, 0.5]})
    masked = data.mask_saturated_snr(df)
    assert masked.iloc[0] == 10.0 and masked.iloc[1:].isna().all()
    assert data.clip_ber([0.0, 0.7]).tolist() == [data.BER_FLOOR, 0.5]


def test_e1_grid_is_dense_in_transition_zone():
    grid = data.e1_beta_grid()
    assert grid[0] == 0.0 and grid[-1] == pytest.approx(0.2)
    assert np.all(np.diff(grid) > 0)
    assert len([b for b in grid if b <= 0.06]) > len(grid) / 2


def test_sweep_defaults_are_selectable_options():
    for spec in data.SWEEPS.values():
        assert spec.default_realizations in data.REALIZATION_OPTIONS


def test_fov_cutoff_distance(base):
    assert data.fov_cutoff_distance(base) == pytest.approx(8.0)  # dz / cos(60°)
    base.receiver.fov_deg = 90.0
    assert data.fov_cutoff_distance(base) is None


def test_status_functions():
    assert data.ber_status(1e-4, 1e-3) == "ok" and data.ber_status(2e-3, 1e-3) == "bad"
    assert data.outage_status(0.0) == "ok" and data.outage_status(0.05) == "warn"
    assert data.outage_status(0.5) == "bad"


def test_distance_curve_and_link_point(base):
    cfg = apply_params(base, UIParams(fov_deg=90.0, n_realizations=50))
    grid = data.distance_grid(cfg, n=5)
    assert grid[0] == pytest.approx(cfg.geometry.vertical_separation_m)
    df = data.distance_curve(cfg, n_realizations=20, n_points=5)
    assert len(df) == 5 and {"wifi_ber_mean", "snr_db_plot", "fov_deg"} <= set(df.columns)
    assert (df["fov_deg"] == 90.0).all()
    row = data.link_point(cfg)
    assert row["snr_th_db"] == pytest.approx(data.snr_threshold_db(1e-3))


def test_prepare_sweep_config_sets_mode_and_sweep():
    base_e1 = load_preset(list_presets()["E1"])
    spec = data.SWEEPS["E1"]
    cfg = data.prepare_sweep_config(base_e1, spec, 100, dust_model="fixed", seed=3)
    assert cfg.environment.dust.model == "fixed"
    assert cfg.experiment.sweep["beta_per_m"] == spec.sweep["beta_per_m"]
    assert cfg.experiment.n_realizations == 100 and cfg.experiment.seed == 3


def test_mc_validation_table_flags():
    base_e1 = load_preset(list_presets()["E1"])
    cfg = data.mc_validation_config(base_e1, n_bits=20_000, seed=1, betas=[0.05])
    table = data.mc_validation_table(run(cfg, run_mc=True), min_errors=100)
    assert table["Errores"].iloc[0] > 0
    assert {"Dentro del IC", "Errores suficientes"} <= set(table.columns)
