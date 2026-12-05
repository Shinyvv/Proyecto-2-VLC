"""Pestaña Validación: BER Monte Carlo bit a bit vs BER semianalítica con IC de Wilson."""

from __future__ import annotations

import pandas as pd
import plotly.graph_objects as go
import streamlit as st

from app.cache import cached_run
from app.components.export import csv_button
from app.components.theme import Theme, pow10_label, plotly_config, style_figure
from app.core import data
from app.state import preset_config

BITS_OPTIONS = {100_000: "100 000", 1_000_000: "1 000 000", 3_000_000: "3 000 000"}
MIN_ERRORS = 100


def validation_figure(df: pd.DataFrame, theme: Theme, n_bits: int, seed: int) -> go.Figure:
    """Curva Q(√SNR) continua y puntos Monte Carlo con barras de Wilson (IC 95 %)."""
    s, lw, ms = theme.series, theme.line_width, theme.marker_size
    lo, hi = float(df["snr_db_mean"].min()) - 0.5, float(df["snr_db_mean"].max()) + 0.5
    curve = data.analytic_curve(lo, hi)
    fig = go.Figure()
    fig.add_trace(go.Scatter(x=curve["snr_db"], y=curve["ber"], mode="lines", name="BER semianalítica Q(√SNR)",
                             line=dict(color=s[0], width=lw),
                             hovertemplate="SNR = %{x:.2f} dB<br>BER = %{y:.3e}<extra></extra>"))
    sub = df[df["mc_errors"] > 0]
    fig.add_trace(go.Scatter(
        x=sub["snr_db_mean"], y=sub["ber_mc"], mode="markers", name="Monte Carlo bit a bit (IC 95 % Wilson)",
        marker=dict(color=s[1], size=ms + 2, symbol="diamond", line=dict(color=theme.surface, width=2)),
        error_y=dict(type="data", array=sub["ber_mc_ci_high"] - sub["ber_mc"],
                     arrayminus=sub["ber_mc"] - sub["ber_mc_ci_low"], thickness=1.5, width=6, color=s[1]),
        customdata=sub[["mc_errors", "ber_mc_ci_low", "ber_mc_ci_high"]].to_numpy(),
        hovertemplate=("SNR = %{x:.2f} dB<br>BER MC = %{y:.3e}<br>errores = %{customdata[0]}<br>"
                       "IC [%{customdata[1]:.2e}, %{customdata[2]:.2e}]<extra></extra>")))
    exps = list(range(-8, 1))
    fig.update_yaxes(type="log", title="BER", tickvals=[10.0 ** e for e in exps],
                     ticktext=[pow10_label(e) for e in exps])
    fig.update_xaxes(title="SNR eléctrica (dB)")
    return style_figure(fig, theme, title=f"Validación OOK · {n_bits:,} bits por punto · semilla {seed}".replace(",", " "),
                        height=440)


def render_validation(theme: Theme, seed: int) -> None:
    """Dibuja la pestaña Validación."""
    base = preset_config("E1")
    cols = st.columns([1.4, 1, 3])
    n_bits = cols[0].select_slider("Bits por punto", options=list(BITS_OPTIONS), value=1_000_000,
                                   format_func=BITS_OPTIONS.get, key="mc_bits",
                                   help="Más bits = más errores contados = intervalo más estrecho.")
    cols[1].metric("Semilla", f"{seed}", help="Se cambia en la barra lateral (controles secundarios).")
    if not theme.presentation:
        cols[2].caption(
            f"Escenario E1 (d = {base.geometry.distance_m:.0f} m, {data.fov_label(base)}) con β fijo en "
            f"{', '.join(f'{b:g}' for b in data.MC_BETAS)} m⁻¹. Valida la implementación del detector OOK "
            "(ruido gaussiano), no el modelo físico del canal."
        )
    cfg = data.mc_validation_config(base, n_bits=n_bits, seed=seed)
    with st.spinner("Simulando bit a bit…"):
        df = cached_run(cfg, run_mc=True)
    st.plotly_chart(validation_figure(df, theme, n_bits, seed), config=plotly_config("validacion_mc"),
                    theme=None, key="fig_mc")
    table = data.mc_validation_table(df, min_errors=MIN_ERRORS)
    n_in = int(table["Dentro del IC"].sum())
    st.markdown(f"**{n_in} de {len(table)}** puntos con la BER semianalítica dentro del IC 95 % de Monte Carlo "
                "(se espera ~95 %, es decir, algún punto fuera es normal).")
    few = table[~table["Errores suficientes"]]
    if len(few):
        st.warning(f"{len(few)} punto(s) con menos de {MIN_ERRORS} errores: su IC es ancho. "
                   "Aumenta los bits por punto.", icon="⚠️")
    st.dataframe(table, hide_index=True, width="stretch",
                 column_config={c: st.column_config.NumberColumn(format="%.3e")
                                for c in ["BER semianalítica", "BER Monte Carlo", "IC 95 % inf.", "IC 95 % sup."]})
    csv_button(table, f"validacion_mc_{n_bits}bits_semilla{seed}.csv", key="dl_mc")
