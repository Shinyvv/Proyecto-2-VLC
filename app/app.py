"""Simulador VLC industrial · aplicación Streamlit.

Lanzamiento:  python -m streamlit run app/app.py
Este archivo solo orquesta: estado, barra lateral y pestañas. La física vive en src/vlc/.
"""

from __future__ import annotations

from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
for p in (str(ROOT / "src"), str(ROOT)):
    if p in sys.path:
        sys.path.remove(p)
    sys.path.insert(0, p)  # ROOT queda primero: 'app' se resuelve como paquete, no como este archivo

import streamlit as st  # noqa: E402

st.set_page_config(page_title="Simulador VLC industrial", page_icon="💡", layout="wide",
                   initial_sidebar_state="expanded")

from app import state  # noqa: E402
from app.components.comparison import render_comparison  # noqa: E402
from app.components.link import render_link  # noqa: E402
from app.components.scene import render_scene  # noqa: E402
from app.components.sidebar import render_export, render_sidebar  # noqa: E402
from app.components.sweeps import render_sweeps  # noqa: E402
from app.components.theme import Theme, detect_dark, inject_css  # noqa: E402
from app.components.validation import render_validation  # noqa: E402
from app.core.params import apply_params, has_errors, validate_params  # noqa: E402

ICONS = {"error": "⛔", "warning": "⚠️", "info": "ℹ️"}
TABS = ["🏭 Escenario", "📶 Enlace", "📈 Barridos", "📡 Comparación", "✅ Validación"]


def main() -> None:
    """Punto de entrada de la app."""
    state.init_state()
    state.persist_widget_state()
    render_sidebar(state.base_config())

    theme = Theme(dark=detect_dark(), presentation=bool(st.session_state[state.PRESENTATION_KEY]))
    inject_css(theme)

    params = state.current_params()
    cfg = apply_params(state.base_config(), params)
    issues = validate_params(cfg)
    valid = not has_errors(issues)
    render_export(cfg, valid)

    st.title("💡 Enlace VLC en una nave industrial")
    if not theme.presentation:
        st.caption("Luz visible OOK-NRZ a 1 Mb/s con polvo, bloqueo de línea de vista y temperatura. "
                   "Métricas del enunciado: **BER** y **probabilidad de interrupción (outage)**.")

    for issue in (i for i in issues if i.level != "info"):
        (st.error if issue.level == "error" else st.warning)(issue.message, icon=ICONS[issue.level])
    notes = [i for i in issues if i.level == "info"]
    if notes and not theme.presentation:
        with st.expander(f"ℹ️ Notas sobre el escenario actual ({len(notes)})"):
            for note in notes:
                st.markdown(f"- {note.message}")
    if not valid:
        st.stop()

    tabs = st.tabs(TABS, key="main_tabs", on_change="rerun")  # ejecución perezosa: solo la pestaña abierta
    renderers = [
        lambda: render_scene(cfg, theme),
        lambda: render_link(cfg, theme),
        lambda: render_sweeps(theme, params.seed),
        lambda: render_comparison(cfg, theme),
        lambda: render_validation(theme, params.seed),
    ]
    for tab, render in zip(tabs, renderers):
        if tab.open:
            with tab:
                render()


main()
