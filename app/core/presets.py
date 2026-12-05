"""Presets E0–E6: lectura de los YAML de config/experiments/."""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from vlc.config import SimConfig, load_config

from app.core.paths import EXPERIMENTS_DIR

SWEEP_LABELS: dict[str, str] = {
    "beta_per_m": "β (m⁻¹)",
    "distance_m": "d (m)",
    "p_b": "p_b",
    "t_a_c": "T_a (°C)",
    "fov_deg": "FOV (°)",
    "i_bg_a": "I_bg (A)",
    "k_t_per_k": "k_T (1/K)",
}


@dataclass(frozen=True)
class PresetInfo:
    """Metadatos de un experimento predefinido."""

    key: str
    label: str
    description: str
    path: Path
    sweep: dict[str, Any] = field(default_factory=dict)

    @property
    def sweep_summary(self) -> str:
        """Texto corto con las variables barridas y su rango."""
        if not self.sweep:
            return "Punto único (sin barrido)."
        parts = []
        for k, vals in self.sweep.items():
            name = SWEEP_LABELS.get(k, k)
            parts.append(f"{name} de {min(vals):g} a {max(vals):g} ({len(vals)} puntos)")
        return "Barrido: " + "; ".join(parts) + "."


def list_presets(directory: Path = EXPERIMENTS_DIR) -> dict[str, PresetInfo]:
    """Devuelve los presets ordenados (E0..E6) indexados por clave ('E0', 'E1', ...)."""
    presets: dict[str, PresetInfo] = {}
    for path in sorted(directory.glob("e*.yaml")):
        cfg = load_config(path)
        key = path.stem.split("_")[0].upper()
        desc = cfg.experiment.description
        label = desc.split(":", 1)[0].strip() if ":" in desc else key
        short = desc.split(":", 1)[1].strip() if ":" in desc else desc
        presets[key] = PresetInfo(
            key=key,
            label=f"{label} · {short}",
            description=short,
            path=path,
            sweep=dict(cfg.experiment.sweep or {}),
        )
    return presets


def load_preset(info: PresetInfo) -> SimConfig:
    """Carga la configuración completa (fusionada con base.yaml) de un preset."""
    return load_config(info.path)
