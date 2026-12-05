"""Rutas del proyecto usadas por la app."""

from __future__ import annotations

from pathlib import Path

ROOT: Path = Path(__file__).resolve().parents[2]
CONFIG_DIR: Path = ROOT / "config"
BASE_YAML: Path = CONFIG_DIR / "base.yaml"
EXPERIMENTS_DIR: Path = CONFIG_DIR / "experiments"
