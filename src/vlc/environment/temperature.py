"""Proceso ambiental térmico: temperatura de unión T_j del LED."""

from __future__ import annotations

import numpy as np

from vlc.config import SimConfig


class TemperatureProcess:
    """Calcula T_j = T_a + R_th * P_disip."""

    def sample(self, cfg: SimConfig, rng: np.random.Generator) -> float:
        t_a = cfg.environment.temperature.t_a_c
        tx = cfg.transmitter
        return float(t_a + tx.r_th_k_per_w * tx.p_disip_w)
