"""Correspondencia entre los nombres del motor (inglés) y los de la API (español).

Los CSV descargables conservan los nombres originales; la API JSON usa los traducidos.
"""

from __future__ import annotations

import math
from typing import Any

# Columnas del DataFrame de vlc.simulation.run (y añadidas por app.core) -> nombre en la API
COLUMNAS: dict[str, str] = {
    "experiment": "experimento",
    "distance_m": "distancia_m",
    "lateral_offset_m": "desplazamiento_m",
    "fov_deg": "fov_grados",
    "dust_model": "modelo_polvo",
    "beta_per_m": "beta_por_m",
    "beta_sampled_mean": "beta_muestreada_media",
    "p_b": "p_b",
    "blocked_frac": "fraccion_bloqueada",
    "t_a_c": "t_a_c",
    "t_j_c": "t_j_c",
    "p_r_w_mean": "p_r_w_media",
    "snr_lin_mean": "snr_lineal_media",
    "snr_db_mean": "snr_db_media",
    "ber_mean": "ber_media",
    "ber_std": "ber_desv",
    "outage_prob": "outage",
    "outage_ci_low": "outage_ic_inf",
    "outage_ci_high": "outage_ic_sup",
    "ber_mc": "ber_mc",
    "mc_errors": "errores_mc",
    "ber_mc_ci_low": "ber_mc_ic_inf",
    "ber_mc_ci_high": "ber_mc_ic_sup",
    "wifi_path_loss_db": "wifi_perdida_trayecto_db",
    "wifi_snr_db_mean": "wifi_snr_db_media",
    "wifi_ber_mean": "wifi_ber_media",
    "wifi_outage_prob": "wifi_outage",
    "wifi_outage_ci_low": "wifi_outage_ic_inf",
    "wifi_outage_ci_high": "wifi_outage_ic_sup",
    "seed": "semilla",
    "git_hash": "git_hash",
    "case": "caso",
}

# Campos de UIParams (app.core.params) -> nombre del parámetro en la API
PARAMETROS: dict[str, str] = {
    "beta_per_m": "beta_por_m",
    "dust_model": "modelo_polvo",
    "sigma_ln": "sigma_ln",
    "beta_max_per_m": "beta_max_por_m",
    "p_b": "p_b",
    "t_a_c": "t_a_c",
    "fov_deg": "fov_grados",
    "lateral_offset_m": "distancia_m",  # la API trabaja con la distancia; el motor con el desplazamiento
    "p_t_w": "p_t_w",
    "i_bg_ma": "i_bg_ma",
    "n_realizations": "realizaciones",
    "seed": "semilla",
}

# Errores de SimConfig.validate (src/vlc/config.py) que puede provocar un control de Explorar:
# primer término del mensaje del motor -> (parámetro de la API, mensaje para la UI)
ERRORES_CONFIG: dict[str, tuple[str, str]] = {
    "beta_per_m": ("beta_por_m", "β no puede ser negativo."),
    "p_b": ("p_b", "La probabilidad de bloqueo p_b debe estar entre 0 y 1."),
    "t_a_c": ("t_a_c", "La temperatura ambiente T_a está fuera del rango físico razonable."),
    "fov_deg": ("fov_grados", "El FOV debe ser mayor que 0° y como mucho 90°."),
    "p_t_25_w": ("p_t_w", "La potencia del LED P_t debe ser mayor que 0 W."),
    "i_bg_a": ("i_bg_ma", "La corriente de fondo I_bg no puede ser negativa."),
    "n_realizations": ("realizaciones", "El número de realizaciones debe ser mayor que 0."),
}

# Casos del desglose E6: etiqueta del informe (columna `case` del CSV) -> clave estable de la API.
# El front pone el texto; los CSV descargables conservan la etiqueta del informe.
CASOS_E6: dict[str, str] = {
    "E0 Ref. (d=4m, FOV=90°)": "referencia",
    "Solo Polvo (d=6m)": "solo_polvo",
    "Solo Bloqueo (d=6m)": "solo_bloqueo",
    "Solo Temp. (d=6m)": "solo_temperatura",
    "E6 Combinado (d=6m)": "combinado",
}

# Modelos de polvo: API -> motor
MODELOS_POLVO: dict[str, str] = {"fijo": "fixed", "lognormal": "lognormal", "beta": "beta"}
MODELOS_POLVO_INVERSO: dict[str, str] = {v: k for k, v in MODELOS_POLVO.items()}

# Estados de app.core.data -> API
ESTADOS: dict[str, str] = {"ok": "cumple", "warn": "atencion", "bad": "no_cumple"}


def valor_json(valor: Any) -> Any:
    """Convierte NaN e infinitos en None y los tipos de numpy en tipos de Python."""
    if hasattr(valor, "item"):
        valor = valor.item()
    if isinstance(valor, float) and not math.isfinite(valor):
        return None
    return valor


def traducir_fila(fila: dict[str, Any]) -> dict[str, Any]:
    """Fila del motor -> fila de la API (columnas desconocidas se descartan)."""
    out: dict[str, Any] = {}
    for clave, valor in fila.items():
        nombre = COLUMNAS.get(clave)
        if nombre is None:
            continue
        valor = valor_json(valor)
        if clave == "dust_model" and isinstance(valor, str):
            valor = MODELOS_POLVO_INVERSO.get(valor, valor)
        if clave == "case" and isinstance(valor, str):
            valor = CASOS_E6.get(valor, valor)
        out[nombre] = valor
    return out
