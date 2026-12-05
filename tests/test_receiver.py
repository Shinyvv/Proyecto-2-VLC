"""Pruebas unitarias para el módulo receptor."""

from vlc.channel import ChannelOut
from vlc.config import load_config
from vlc.environment.base import EnvState
from vlc.receiver import noise_variance, snr


def test_noise_increases_with_bg_and_temperature():
    cfg = load_config("config/base.yaml")
    _, _, s2_low_bg = noise_variance(1e-5, cfg, t_a_c=25.0)

    cfg.receiver.i_bg_a = 5e-3
    _, _, s2_high_bg = noise_variance(1e-5, cfg, t_a_c=25.0)
    assert s2_high_bg > s2_low_bg

    _, _, s2_hot = noise_variance(1e-5, cfg, t_a_c=70.0)
    assert s2_hot > s2_high_bg


def test_snr_increases_with_received_power():
    cfg = load_config("config/base.yaml")
    env = EnvState(t_a_c=25.0)
    ch_low = ChannelOut(H0=1e-6, H=1e-6, P_r=1e-6, d=4.0, phi_rad=0.0, psi_rad=0.0)
    ch_high = ChannelOut(H0=1e-5, H=1e-5, P_r=1e-5, d=4.0, phi_rad=0.0, psi_rad=0.0)
    assert snr(ch_high, cfg, env) > snr(ch_low, cfg, env)


def test_i_bg_scales_with_fov():
    cfg = load_config("config/base.yaml")
    cfg.receiver.fov_deg = 60.0
    _, _, s2_60 = noise_variance(1e-5, cfg, t_a_c=25.0)
    cfg.receiver.fov_deg = 90.0
    _, _, s2_90 = noise_variance(1e-5, cfg, t_a_c=25.0)
    assert s2_90 > s2_60
