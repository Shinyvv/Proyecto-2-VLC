"""Proceso ambiental de extinción por polvo (Beer-Lambert)."""

from __future__ import annotations

import numpy as np

from vlc.config import SimConfig


class DustProcess:
    """Muestrea el coeficiente de extinción beta (m^-1)."""

    def sample(self, cfg: SimConfig, rng: np.random.Generator) -> float:
        dust = cfg.environment.dust
        if dust.model == "fixed":
            return float(dust.beta_per_m)
        if dust.model == "lognormal":
            if dust.beta_per_m <= 0.0:
                return 0.0
            sigma = dust.sigma_ln
            mu = np.log(dust.beta_per_m) - 0.5 * (sigma ** 2)
            return float(rng.lognormal(mean=mu, sigma=sigma))
        if dust.model == "beta":
            u = rng.beta(dust.alpha, dust.beta_shape)
            return float(u * dust.beta_max_per_m)
        raise ValueError(f"Modelo de polvo desconocido: {dust.model}")
