"""Geometría de la escena para dibujar (vista lateral y superior), derivada de SimConfig.

No hay física nueva: distancias y ángulos se obtienen de vlc.channel.gain.
"""

from __future__ import annotations

from dataclasses import dataclass
import math

import numpy as np

from vlc.channel import gain
from vlc.config import SimConfig
from vlc.environment.base import EnvState


@dataclass(frozen=True)
class Box:
    """Rectángulo alineado con los ejes (xmin, xmax, zmin, zmax)."""

    xmin: float
    xmax: float
    zmin: float
    zmax: float


@dataclass(frozen=True)
class SceneGeometry:
    """Magnitudes geométricas del enlace para la vista de escenario."""

    tx_x: float
    tx_y: float
    tx_z: float
    rx_x: float
    rx_y: float
    rx_z: float
    ceiling_m: float
    dz_m: float
    lateral_offset_m: float
    distance_m: float
    phi_deg: float
    psi_deg: float
    half_angle_deg: float
    fov_deg: float
    in_fov: bool
    in_half_power_cone: bool
    h0: float
    room_side: Box  # vista lateral (x, z)
    room_top: Box  # vista superior (x, y) usando zmin/zmax como ymin/ymax

    @property
    def half_power_radius_m(self) -> float:
        """Radio, en el plano del receptor, del cono de media potencia del LED."""
        return self.dz_m * math.tan(math.radians(self.half_angle_deg))

    @property
    def fov_radius_m(self) -> float:
        """Radio máximo en el plano del receptor donde el LED sigue dentro del FOV."""
        if self.fov_deg >= 89.999:
            return math.inf
        return self.dz_m * math.tan(math.radians(self.fov_deg))


def scene_geometry(cfg: SimConfig) -> SceneGeometry:
    """Calcula la geometría a partir de la configuración (sin valores fijos)."""
    g = cfg.geometry
    tx = g.tx_position_m
    rx = g.rx_position_m
    ch = gain(cfg, EnvState(beta=0.0, blocked=False, t_j_c=25.0, t_a_c=25.0), p_t=1.0)
    half_l = 0.5 * g.room_length_m
    half_w = 0.5 * g.room_width_m
    phi = math.degrees(float(ch.phi_rad))
    psi = math.degrees(float(ch.psi_rad))
    return SceneGeometry(
        tx_x=float(tx[0]), tx_y=float(tx[1]), tx_z=float(tx[2]),
        rx_x=float(rx[0]), rx_y=float(rx[1]), rx_z=float(rx[2]),
        ceiling_m=float(g.ceiling_height_m),
        dz_m=float(g.vertical_separation_m),
        lateral_offset_m=float(g.rx_lateral_offset_m),
        distance_m=float(ch.d),
        phi_deg=phi,
        psi_deg=psi,
        half_angle_deg=float(cfg.transmitter.half_angle_deg),
        fov_deg=float(cfg.receiver.fov_deg),
        in_fov=bool(ch.H0 > 0.0),
        in_half_power_cone=phi <= cfg.transmitter.half_angle_deg + 1e-9,
        h0=float(ch.H0),
        room_side=Box(tx[0] - half_l, tx[0] + half_l, 0.0, float(g.ceiling_height_m)),
        room_top=Box(tx[0] - half_l, tx[0] + half_l, tx[1] - half_w, tx[1] + half_w),
    )


def ray_to_box(
    origin: tuple[float, float],
    angle_deg: float,
    box: Box,
    downward: bool,
) -> tuple[float, float]:
    """Extremo de un rayo en el plano x-z que parte de `origin` y sale de `box`.

    `angle_deg` se mide desde la vertical (positivo hacia +x). Si `downward` es True el
    rayo apunta hacia -z (cono del LED); si no, hacia +z (FOV del receptor).
    """
    a = math.radians(angle_deg)
    dx = math.sin(a)
    dz = -math.cos(a) if downward else math.cos(a)
    x0, z0 = origin
    ts: list[float] = []
    if dx > 1e-12:
        ts.append((box.xmax - x0) / dx)
    elif dx < -1e-12:
        ts.append((box.xmin - x0) / dx)
    if dz > 1e-12:
        ts.append((box.zmax - z0) / dz)
    elif dz < -1e-12:
        ts.append((box.zmin - z0) / dz)
    t = max(0.0, min(ts)) if ts else 0.0
    return x0 + t * dx, z0 + t * dz


def cone_polygon(
    origin: tuple[float, float],
    half_angle_deg: float,
    box: Box,
    downward: bool,
    n_samples: int = 121,
) -> tuple[list[float], list[float]]:
    """Polígono (x, z) del cono recortado por la nave, listo para rellenar.

    Se muestrean los ángulos del cono; como la nave es convexa, los extremos de los rayos
    recorren su borde y el polígono resultante sigue las esquinas.
    """
    angles = np.linspace(-half_angle_deg, half_angle_deg, n_samples)
    pts = [ray_to_box(origin, float(a), box, downward) for a in angles]
    xs = [origin[0]] + [p[0] for p in pts] + [origin[0]]
    zs = [origin[1]] + [p[1] for p in pts] + [origin[1]]
    return xs, zs


def dust_visual(beta_per_m: float, beta_ref: float = 0.5) -> tuple[int, float]:
    """(n_partículas, opacidad) para representar el polvo; ambos crecen con β."""
    if beta_per_m <= 0.0:
        return 0, 0.0
    level = min(beta_per_m / beta_ref, 1.0)
    n = int(round(40 + 560 * level))
    opacity = 0.15 + 0.65 * level
    return n, opacity


def dust_particles(n: int, box: Box, seed: int = 7) -> tuple[np.ndarray, np.ndarray]:
    """Posiciones pseudoaleatorias estables de partículas dentro de un rectángulo."""
    rng = np.random.default_rng(seed)
    xs = rng.uniform(box.xmin, box.xmax, size=n)
    zs = rng.uniform(box.zmin, box.zmax, size=n)
    return xs, zs


def obstacle_rect(geo: SceneGeometry, width_m: float = 0.8) -> Box:
    """Obstáculo móvil (p. ej., carga de grúa o AGV alto) que corta el rayo en su punto medio."""
    xm = 0.5 * (geo.tx_x + geo.rx_x)
    zm = 0.5 * (geo.tx_z + geo.rx_z)
    return Box(xm - width_m / 2, xm + width_m / 2, 0.0, min(geo.ceiling_m, zm + 0.6))


def opacidad_obstaculo(p_b: float) -> float:
    """Opacidad visual del obstáculo móvil: 0 sin bloqueo; de 0.25 a 1 hasta saturar en p_b = 0.3."""
    if p_b <= 0.0:
        return 0.0
    return 0.25 + 0.75 * min(p_b / 0.3, 1.0)
