"""Pestaña Comparación: VLC (escenario actual) vs Wi-Fi 5 GHz contra distancia."""

from __future__ import annotations

import plotly.graph_objects as go
from plotly.subplots import make_subplots
import streamlit as st

from vlc.config import SimConfig

from app.cache import cached_run
from app.components.export import csv_button
from app.components.link import CURVE_REALIZATIONS, fov_cut_marker, threshold_line
from app.components.theme import ber_log_axis, ber_text, Theme, plotly_config, style_figure
from app.core import data

LIMITATIONS = (
    "**Comparación parcial.** El modelo Wi-Fi (pérdida en dos pendientes con quiebre a 5 m, sombra log-normal "
    "σ = 4 dB, BPSK a 1 Mb/s, pérdida extra de 15 dB al bloquear) **no incluye interferencia "
    "electromagnética industrial (EMI) ni multitrayecto**, y el polvo no afecta a 5 GHz. Por eso favorece a "
    "Wi-Fi: la ventaja principal de VLC en planta (inmunidad a EMI) no aparece en esta gráfica."
)


def comparison_figure(df, cfg: SimConfig, theme: Theme, show_wifi: bool):
    """BER y outage contra distancia para VLC y, si se activa, Wi-Fi."""
    target = cfg.experiment.ber_target
    fig = make_subplots(rows=1, cols=2, horizontal_spacing=0.1,
                        subplot_titles=("BER promedio", "Probabilidad de interrupción"))
    s, lw, ms = theme.series, theme.line_width, theme.marker_size
    x = df["distance_m"]
    curves = [("VLC (escenario actual)", "ber_mean", "outage_prob", s[0], "circle", "solid")]
    if show_wifi:
        curves.append(("Wi-Fi 5 GHz (sin EMI ni multitrayecto)", "wifi_ber_mean", "wifi_outage_prob",
                       s[1], "triangle-up", "dash"))
    for name, ber_col, out_col, color, symbol, dash in curves:
        common = dict(mode="lines+markers", line=dict(color=color, width=lw, dash=dash),
                      marker=dict(size=ms, symbol=symbol), legendgroup=name)
        fig.add_trace(go.Scatter(x=x, y=data.clip_ber(df[ber_col]), name=name, customdata=df[ber_col],
                                 hovertemplate=f"{name}<br>d = %{{x:.2f}} m<br>BER = %{{customdata:.2e}}<extra></extra>",
                                 **common), 1, 1)
        fig.add_trace(go.Scatter(x=x, y=df[out_col], name=name, showlegend=False,
                                 hovertemplate=f"{name}<br>d = %{{x:.2f}} m<br>P_out = %{{y:.3f}}<extra></extra>",
                                 **common), 1, 2)
    threshold_line(fig, target, f"BER = {ber_text(target)}", theme, 1, 1, log=True)
    ber_log_axis(fig, 1, 1)
    fov_cut_marker(fig, cfg, float(x.max()), theme)
    fig.update_yaxes(range=[-0.03, 1.05], row=1, col=2)
    fig.update_xaxes(title_text="Distancia d (m)")
    fig = style_figure(fig, theme, title=f"VLC vs Wi-Fi 5 GHz · VLC con {data.fov_label(cfg)}", height=400)
    fig.update_annotations(font=dict(size=theme.font_size))
    return fig


def render_comparison(cfg: SimConfig, theme: Theme) -> None:
    """Dibuja la pestaña Comparación."""
    show_wifi = st.toggle("Mostrar Wi-Fi 5 GHz", value=True, key="show_wifi",
                          help="Superpone el enlace Wi-Fi 5 GHz del módulo vlc.comparison (mismo p_b).")
    st.warning(LIMITATIONS, icon="⚠️")
    n_curve = min(cfg.experiment.n_realizations, CURVE_REALIZATIONS)
    with st.spinner("Calculando VLC y Wi-Fi contra distancia…"):
        df = data.distance_curve(cfg, n_realizations=n_curve, with_wifi=True, runner=cached_run)
    st.caption(f"VLC: {data.scenario_label(cfg)} · {n_curve} realizaciones por punto.")
    st.plotly_chart(comparison_figure(df, cfg, theme, show_wifi), config=plotly_config("vlc_vs_wifi"),
                    theme=None, key="fig_cmp")
    cols = ["distance_m", "fov_deg", "beta_per_m", "p_b", "ber_mean", "outage_prob"]
    if show_wifi:
        cols += ["wifi_path_loss_db", "wifi_snr_db_mean", "wifi_ber_mean", "wifi_outage_prob"]
    csv_button(df[cols], "vlc_vs_wifi.csv", key="dl_cmp")
