"""Estado de la sesión de Streamlit: presets, restablecer y lectura de los controles."""

from __future__ import annotations

import math

import streamlit as st

from vlc.config import SimConfig

from app.core.params import UIParams, params_from_config
from app.core.presets import PresetInfo, list_presets, load_preset

REFERENCE_PRESET = "E0"

# Clave de session_state para cada parámetro de la UI
KEYS = {
    "beta_per_m": "p_beta",
    "dust_model": "p_dust_model",
    "sigma_ln": "p_sigma_ln",
    "beta_max_per_m": "p_beta_max",
    "p_b": "p_pb",
    "t_a_c": "p_ta",
    "fov_deg": "p_fov",
    "lateral_offset_m": "p_offset",
    "p_t_w": "p_pt",
    "i_bg_ma": "p_ibg",
    "n_realizations": "p_nreal",
    "seed": "p_seed",
}
DISTANCE_KEY = "p_distance"
POS_MODE_KEY = "p_pos_mode"
PRESET_KEY = "preset"
PRESENTATION_KEY = "presentation"


@st.cache_resource
def presets() -> dict[str, PresetInfo]:
    """Presets E0–E6 (se leen una vez por proceso)."""
    return list_presets()


@st.cache_resource
def preset_config(key: str) -> SimConfig:
    """Configuración completa del preset (no modificar: se usa como plantilla)."""
    return load_preset(presets()[key])


def _write_params(cfg: SimConfig) -> None:
    p = params_from_config(cfg)
    for field, skey in KEYS.items():
        val = getattr(p, field)
        st.session_state[skey] = round(val, 4) if isinstance(val, float) else val
    st.session_state[DISTANCE_KEY] = round(cfg.geometry.distance_m, 2)


def init_state() -> None:
    """Inicializa la sesión con la referencia E0 la primera vez."""
    if PRESET_KEY not in st.session_state:
        st.session_state[PRESET_KEY] = REFERENCE_PRESET
        st.session_state[POS_MODE_KEY] = "Distancia d"
        st.session_state[PRESENTATION_KEY] = False
        _write_params(preset_config(REFERENCE_PRESET))


def persist_widget_state() -> None:
    """Evita que Streamlit borre valores de controles ocultos (p. ej., en modo presentación)."""
    for skey in [*KEYS.values(), DISTANCE_KEY, POS_MODE_KEY]:
        if skey in st.session_state:
            st.session_state[skey] = st.session_state[skey]


def on_preset_change() -> None:
    """Callback: carga los valores del YAML del preset elegido."""
    _write_params(preset_config(st.session_state[PRESET_KEY]))


def reset_to_reference() -> None:
    """Callback del botón 'Restablecer a referencia (E0)'."""
    st.session_state[PRESET_KEY] = REFERENCE_PRESET
    _write_params(preset_config(REFERENCE_PRESET))


def sync_offset_from_distance() -> None:
    """Callback: al mover d, actualiza el desplazamiento lateral equivalente."""
    cfg = preset_config(st.session_state[PRESET_KEY])
    dz = cfg.geometry.vertical_separation_m
    d = max(float(st.session_state[DISTANCE_KEY]), dz)
    st.session_state[KEYS["lateral_offset_m"]] = round(math.sqrt(d * d - dz * dz), 3)


def sync_distance_from_offset() -> None:
    """Callback: al mover el desplazamiento, actualiza d."""
    cfg = preset_config(st.session_state[PRESET_KEY])
    dz = cfg.geometry.vertical_separation_m
    x = float(st.session_state[KEYS["lateral_offset_m"]])
    st.session_state[DISTANCE_KEY] = round(math.hypot(dz, x), 2)


def current_params() -> UIParams:
    """Lee los controles desde session_state."""
    vals = {field: st.session_state[skey] for field, skey in KEYS.items()}
    vals["n_realizations"] = int(vals["n_realizations"])
    vals["seed"] = int(vals["seed"])
    return UIParams(**vals)


def base_config() -> SimConfig:
    """Plantilla del preset activo (geometría y parámetros no expuestos en la UI)."""
    return preset_config(st.session_state[PRESET_KEY])
