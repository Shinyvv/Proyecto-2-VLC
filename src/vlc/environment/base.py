"""Interfaz base y estado ambiental para el canal VLC."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol
import numpy as np

from vlc.config import SimConfig


@dataclass
class EnvState:
    """Estado muestreado del entorno para una realización."""

    beta: float = 0.0
    blocked: bool = False
    t_j_c: float = 45.0
    t_a_c: float = 25.0


class EnvironmentProcess(Protocol):
    """Interfaz común para procesos ambientales extensibles."""

    def sample(self, cfg: SimConfig, rng: np.random.Generator) -> float | bool:
        """Muestrea el factor ambiental correspondiente."""
        ...
