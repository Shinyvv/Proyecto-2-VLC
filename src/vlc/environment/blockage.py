"""Proceso ambiental de bloqueo aleatorio de la línea de vista (LOS)."""

from __future__ import annotations

import numpy as np

from vlc.config import SimConfig


class BlockageProcess:
    """Muestrea bloqueo binario Bernoulli con probabilidad p_b."""

    def sample(self, cfg: SimConfig, rng: np.random.Generator) -> bool:
        p_b = cfg.environment.blockage.p_b
        if p_b <= 0.0:
            return False
        if p_b >= 1.0:
            return True
        return bool(rng.random() < p_b)
