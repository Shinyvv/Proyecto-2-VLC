"""Módulo de canal óptico VLC: ganancia LOS Lambertiana, extinción por polvo y bloqueo."""

from __future__ import annotations

from dataclasses import dataclass
import math
import numpy as np

from vlc.config import SimConfig
from vlc.environment.base import EnvState
from vlc.transmitter import lambertian_order, led_optical_power


@dataclass
class ChannelOut:
    """Salida del canal óptico."""

    H0: float | np.ndarray
    H: float | np.ndarray
    P_r: float | np.ndarray
    d: float | np.ndarray
    phi_rad: float | np.ndarray
    psi_rad: float | np.ndarray


def _normalize(v: np.ndarray) -> np.ndarray:
    norm = np.linalg.norm(v, axis=-1, keepdims=True)
    return v / np.where(norm == 0.0, 1.0, norm)


def concentrator_gain(psi_rad: np.ndarray, fov_rad: float, n_ref: float) -> np.ndarray:
    """Ganancia del concentrador óptico g(psi) = n^2 / sin^2(Psi_c) dentro del FOV."""
    g_val = (n_ref ** 2) / (math.sin(fov_rad) ** 2)
    return np.where(psi_rad <= fov_rad, g_val, 0.0)


def los_gain(
    tx_pos: np.ndarray | list[float],
    rx_pos: np.ndarray | list[float],
    tx_normal: np.ndarray | list[float],
    rx_normal: np.ndarray | list[float],
    m: float,
    area_m2: float,
    filter_transmittance: float,
    refractive_index: float,
    fov_deg: float,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Calcula H0, distancia d y ángulos phi, psi (en rad) de forma vectorizada."""
    tx_arr = np.asarray(tx_pos, dtype=np.float64)
    rx_arr = np.asarray(rx_pos, dtype=np.float64)
    n_tx = _normalize(np.asarray(tx_normal, dtype=np.float64))
    n_rx = _normalize(np.asarray(rx_normal, dtype=np.float64))

    vec = rx_arr - tx_arr
    d = np.linalg.norm(vec, axis=-1)
    u = vec / np.where(d[..., None] == 0.0, 1.0, d[..., None])

    cos_phi = np.clip(np.sum(u * n_tx, axis=-1), -1.0, 1.0)
    cos_psi = np.clip(np.sum((-u) * n_rx, axis=-1), -1.0, 1.0)

    phi_rad = np.arccos(cos_phi)
    psi_rad = np.arccos(cos_psi)
    fov_rad = math.radians(fov_deg)

    g_psi = concentrator_gain(psi_rad, fov_rad, refractive_index)
    in_fov = (psi_rad <= fov_rad) & (cos_phi > 0.0) & (cos_psi > 0.0) & (d > 0.0)

    h0 = np.where(
        in_fov,
        ((m + 1.0) * area_m2 / (2.0 * math.pi * (d ** 2)))
        * (np.maximum(cos_phi, 0.0) ** m)
        * filter_transmittance
        * g_psi
        * np.maximum(cos_psi, 0.0),
        0.0,
    )
    return h0, d, phi_rad, psi_rad


def gain(
    cfg: SimConfig,
    env_state: EnvState,
    p_t: float | None = None,
    rx_pos_override: np.ndarray | list[float] | None = None,
) -> ChannelOut:
    """Calcula ganancia total del canal H = H0 * exp(-beta*d) * b y potencia recibida P_r."""
    geom = cfg.geometry
    rx = cfg.receiver
    tx = cfg.transmitter

    m = lambertian_order(tx.half_angle_deg)
    rx_pos = geom.rx_position_m if rx_pos_override is None else rx_pos_override

    h0, d, phi_rad, psi_rad = los_gain(
        tx_pos=geom.tx_position_m,
        rx_pos=rx_pos,
        tx_normal=geom.tx_normal,
        rx_normal=geom.rx_normal,
        m=m,
        area_m2=rx.area_m2,
        filter_transmittance=rx.filter_transmittance,
        refractive_index=rx.refractive_index,
        fov_deg=rx.fov_deg,
    )

    dust_factor = np.exp(-env_state.beta * d)
    blockage_factor = 0.0 if env_state.blocked else 1.0
    h_total = h0 * dust_factor * blockage_factor

    p_tx = led_optical_power(cfg, env_state.t_j_c) if p_t is None else p_t
    p_r = p_tx * h_total

    if np.ndim(h0) == 0:
        return ChannelOut(
            H0=float(h0),
            H=float(h_total),
            P_r=float(p_r),
            d=float(d),
            phi_rad=float(phi_rad),
            psi_rad=float(psi_rad),
        )
    return ChannelOut(H0=h0, H=h_total, P_r=p_r, d=d, phi_rad=phi_rad, psi_rad=psi_rad)
