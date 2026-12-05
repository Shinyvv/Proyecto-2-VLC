"""Pruebas unitarias para el módulo de canal óptico."""

import math
import numpy as np

from vlc.channel import gain
from vlc.config import load_config
from vlc.environment.base import EnvState


def test_channel_manual_calculation_on_axis():
    cfg = load_config("config/base.yaml")
    env = EnvState(beta=0.0, blocked=False, t_j_c=25.0, t_a_c=25.0)
    out = gain(cfg, env, p_t=1.0)

    # m=1, A=1e-4, d=4, phi=psi=0, Ts=1, n=1.5, FOV=60 deg => g = 1.5^2 / sin(60)^2 = 2.25 / 0.75 = 3.0
    expected_g = (1.5 ** 2) / (math.sin(math.radians(60.0)) ** 2)
    expected_h0 = (2.0 * 1e-4 / (2.0 * math.pi * 16.0)) * 1.0 * expected_g * 1.0
    assert math.isclose(out.d, 4.0, rel_tol=1e-9)
    assert math.isclose(out.H0, expected_h0, rel_tol=1e-9)
    assert math.isclose(out.H, expected_h0, rel_tol=1e-9)
    assert out.P_r <= 1.0


def test_channel_inverse_square_law_at_fixed_angle():
    cfg = load_config("config/base.yaml")
    env = EnvState(beta=0.0, blocked=False, t_j_c=25.0, t_a_c=25.0)

    # Con receptor directamente debajo (phi=psi=0), H0 debe caer como d^-2
    out_4m = gain(cfg, env, p_t=1.0, rx_pos_override=[0.0, 0.0, 1.0])
    out_8m = gain(cfg, env, p_t=1.0, rx_pos_override=[0.0, 0.0, -3.0])
    assert math.isclose(out_4m.d, 4.0)
    assert math.isclose(out_8m.d, 8.0)
    assert math.isclose(out_4m.H0 / out_8m.H0, 4.0, rel_tol=1e-9)


def test_channel_monotonic_with_dust_and_distance():
    cfg = load_config("config/base.yaml")
    p_clean_near = gain(cfg, EnvState(beta=0.0, t_j_c=25.0)).P_r
    p_dusty_near = gain(cfg, EnvState(beta=0.5, t_j_c=25.0)).P_r
    p_clean_far = gain(
        cfg, EnvState(beta=0.0, t_j_c=25.0), rx_pos_override=[5.0, 0.0, 1.0]
    ).P_r
    assert p_dusty_near < p_clean_near
    assert p_clean_far < p_clean_near


def test_channel_fov_cutoff():
    cfg = load_config("config/base.yaml")
    # FOV = 60 deg; con z_tx=5, z_rx=1 (dz=4), desplazamiento x=10 => atan(10/4) = 68.2 deg > 60 deg
    out = gain(cfg, EnvState(beta=0.0, t_j_c=25.0), rx_pos_override=[10.0, 0.0, 1.0])
    assert out.H0 == 0.0
    assert out.P_r == 0.0
