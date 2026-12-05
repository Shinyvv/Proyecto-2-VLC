"""Barra lateral: presets, controles con tooltips, restablecer y exportar YAML."""

from __future__ import annotations

import math

import streamlit as st

from vlc.config import SimConfig

from app import state
from app.core.params import DUST_MODES, RANGES, beta_mode_mean, config_to_yaml

N_REAL_OPTIONS = [100, 200, 500, 1000, 2000, 5000]

HELP = {
    "preset": "Carga los valores del YAML del experimento (config/experiments/). Puedes ajustarlos después.",
    "beta": "Coeficiente de extinción por polvo β (m⁻¹). Atenuación de Beer-Lambert: exp(−β·d). "
            "β = 0 es aire limpio; 0.2 m⁻¹ es polvo moderado.",
    "dust_model": "Fijo: β constante en todas las realizaciones (el outage solo vale 0 o 1). "
                  "Lognormal: β fluctúa alrededor de su media con dispersión σ_ln. "
                  "Beta: β = β_máx · U, con U ~ Beta(α, b); la media la fija β_máx.",
    "sigma_ln": "Desviación típica del logaritmo de β (modo lognormal). 0.35 es el valor de E1/E5/E6.",
    "beta_max": "Valor máximo de β en el modo Beta (la media es β_máx·α/(α+b)).",
    "p_b": "Probabilidad de que un obstáculo móvil (AGV, grúa, persona) corte la línea de vista en "
           "una realización. Durante el bloqueo la potencia recibida es 0.",
    "t_a": "Temperatura ambiente. Sube la temperatura de unión del LED (T_j = T_a + R_th·P_disip), "
           "baja su potencia óptica y aumenta el ruido térmico del receptor.",
    "fov": "Campo de visión (semiángulo) del fotodetector. Un FOV mayor acepta rayos más inclinados, "
           "pero reduce la ganancia del concentrador y, con el escalado activo, aumenta la luz ambiental I_bg.",
    "pos_mode": "Elige si controlas la distancia LED–fotodetector o el desplazamiento horizontal del receptor.",
    "distance": "Distancia en línea recta LED–fotodetector. El mínimo es la separación vertical "
                "(techo − altura del receptor).",
    "offset": "Desplazamiento horizontal del receptor respecto de la vertical del LED.",
    "p_t": "Potencia óptica promedio del LED a 25 °C (P_t,25).",
    "i_bg": "Fotocorriente de luz ambiental de referencia (para FOV = 60°). Genera ruido shot.",
    "n_real": "Número de realizaciones aleatorias del entorno por punto (polvo, bloqueo). Más realizaciones "
              "= intervalos de confianza más estrechos, pero cálculo más lento.",
    "seed": "Semilla del generador aleatorio: con la misma semilla los resultados son reproducibles.",
    "presentation": "Agranda fuentes y gráficos y oculta los controles secundarios (P_t, I_bg, "
                    "realizaciones, semilla).",
}


def render_sidebar(base: SimConfig) -> None:
    """Dibuja todos los controles. Los valores quedan en st.session_state."""
    sb = st.sidebar
    sb.toggle("🎤 Modo presentación", key=state.PRESENTATION_KEY, help=HELP["presentation"])
    presentation = bool(st.session_state[state.PRESENTATION_KEY])

    presets = state.presets()
    sb.selectbox(
        "Experimento (preset)",
        options=list(presets.keys()),
        format_func=lambda k: presets[k].label,
        key=state.PRESET_KEY,
        on_change=state.on_preset_change,
        help=HELP["preset"],
    )
    info = presets[st.session_state[state.PRESET_KEY]]
    if not presentation:
        sb.caption(info.sweep_summary + " La pestaña *Barridos* reproduce E1–E5.")
    sb.button("↺ Restablecer a referencia (E0)", on_click=state.reset_to_reference, width="stretch")

    # --- Polvo ---------------------------------------------------------------
    sb.subheader("Polvo")
    sb.radio(
        "Modo de polvo", options=list(DUST_MODES.keys()), format_func=DUST_MODES.get,
        key=state.KEYS["dust_model"], horizontal=True, help=HELP["dust_model"],
    )
    mode = st.session_state[state.KEYS["dust_model"]]
    if mode == "beta":
        lo, hi = RANGES["beta_max_per_m"]
        sb.slider("β máximo (m⁻¹)", lo, hi, step=0.05, key=state.KEYS["beta_max_per_m"], help=HELP["beta_max"])
        d = base.environment.dust
        mean = st.session_state[state.KEYS["beta_max_per_m"]] * d.alpha / (d.alpha + d.beta_shape)
        sb.caption(f"Media resultante: β̄ = {mean:.3f} m⁻¹ (α = {d.alpha:g}, b = {d.beta_shape:g}).")
    else:
        lo, hi = RANGES["beta_per_m"]
        sb.slider("β medio (m⁻¹)", lo, hi, step=0.005, format="%.3f",
                  key=state.KEYS["beta_per_m"], help=HELP["beta"])
        if mode == "lognormal" and not presentation:
            lo, hi = RANGES["sigma_ln"]
            sb.slider("σ_ln (dispersión)", lo, hi, step=0.05, key=state.KEYS["sigma_ln"], help=HELP["sigma_ln"])

    # --- Bloqueo y temperatura ----------------------------------------------
    sb.subheader("Bloqueo y temperatura")
    sb.slider("p_b · probabilidad de bloqueo", *RANGES["p_b"], step=0.01, key=state.KEYS["p_b"], help=HELP["p_b"])
    sb.slider("T_a · temperatura ambiente (°C)", *RANGES["t_a_c"], step=1.0, key=state.KEYS["t_a_c"], help=HELP["t_a"])

    # --- Geometría y receptor -------------------------------------------------
    sb.subheader("Geometría y receptor")
    sb.slider("FOV del receptor (°)", *RANGES["fov_deg"], step=1.0, key=state.KEYS["fov_deg"], help=HELP["fov"])
    g = base.geometry
    dz = g.vertical_separation_m
    half_room = 0.5 * g.room_length_m
    sb.radio("Posición del receptor", ["Distancia d", "Desplazamiento lateral"],
             key=state.POS_MODE_KEY, horizontal=True, help=HELP["pos_mode"])
    if st.session_state[state.POS_MODE_KEY] == "Distancia d":
        sb.slider("d · distancia LED–PD (m)", float(dz), round(math.hypot(dz, half_room), 2), step=0.05,
                  key=state.DISTANCE_KEY, on_change=state.sync_offset_from_distance, help=HELP["distance"])
    else:
        sb.slider("x · desplazamiento lateral (m)", 0.0, float(half_room), step=0.01,
                  key=state.KEYS["lateral_offset_m"], on_change=state.sync_distance_from_offset,
                  help=HELP["offset"])
    sb.caption(f"Techo {g.ceiling_height_m:g} m · receptor a {g.rx_height_m:g} m · separación vertical {dz:g} m")

    # --- Controles secundarios (ocultos en modo presentación) ----------------
    if not presentation:
        with sb.expander("Transmisor, ruido y simulación", expanded=False):
            st.slider("P_t · potencia óptica del LED (W)", *RANGES["p_t_w"], step=0.1,
                      key=state.KEYS["p_t_w"], help=HELP["p_t"])
            st.slider("I_bg · corriente de fondo (mA)", *RANGES["i_bg_ma"], step=0.1,
                      key=state.KEYS["i_bg_ma"], help=HELP["i_bg"])
            st.select_slider("Realizaciones por punto", options=N_REAL_OPTIONS,
                             key=state.KEYS["n_realizations"], help=HELP["n_real"])
            st.number_input("Semilla", min_value=0, max_value=2**31 - 1, step=1,
                            key=state.KEYS["seed"], help=HELP["seed"])


def render_export(cfg: SimConfig, valid: bool) -> None:
    """Botón para descargar la configuración actual en YAML."""
    st.sidebar.divider()
    st.sidebar.download_button(
        "⬇ Exportar configuración (YAML)",
        data=config_to_yaml(cfg) if valid else "",
        file_name=f"vlc_config_{st.session_state[state.PRESET_KEY].lower()}.yaml",
        mime="text/yaml",
        disabled=not valid,
        width="stretch",
        help="Configuración completa, cargable con vlc.config.load_config().",
    )


def dust_mode_caption(cfg: SimConfig) -> str:
    """Texto corto con el β efectivo según el modo."""
    d = cfg.environment.dust
    if d.model == "beta":
        return f"β ~ Beta, media {beta_mode_mean(cfg):.3f} m⁻¹"
    if d.model == "lognormal":
        return f"β lognormal, media {d.beta_per_m:.3f} m⁻¹, σ_ln = {d.sigma_ln:.2f}"
    return f"β fijo = {d.beta_per_m:.3f} m⁻¹"
