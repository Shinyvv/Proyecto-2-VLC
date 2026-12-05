"""Ejecución con caché de vlc.simulation.run (la clave es la configuración serializada)."""

from __future__ import annotations

import json

import pandas as pd
import streamlit as st

from vlc.config import SimConfig, from_dict
from vlc.simulation import run


@st.cache_data(show_spinner=False, max_entries=256)
def _run_json(cfg_json: str, run_mc: bool) -> pd.DataFrame:
    cfg = from_dict(json.loads(cfg_json))
    return run(cfg, run_mc=run_mc)


def cached_run(cfg: SimConfig, run_mc: bool = False) -> pd.DataFrame:
    """Igual que vlc.simulation.run(cfg, run_mc) pero memorizado por configuración."""
    cfg_json = json.dumps(cfg.to_dict(), sort_keys=True)
    return _run_json(cfg_json, run_mc).copy()
