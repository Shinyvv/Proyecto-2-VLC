"""Pestaña Enlace: indicadores grandes (SNR, BER, outage, P_r) y curvas contra distancia."""

from __future__ import annotations

import math

import pandas as pd
import plotly.graph_objects as go
from plotly.subplots import make_subplots
import streamlit as st

from vlc.config import SimConfig

from app.cache import cached_run
from app.components.export import csv_button
from app.components.theme import ber_log_axis, ber_text, Theme, kpi_card, plotly_config, style_figure
from app.core import data
from app.core.params import apply_params, params_from_config
from app.state import preset_config

CURVE_REALIZATIONS = 300


def threshold_line(
    fig: go.Figure, y: float, text: str, theme: Theme,
    row: int | None = None, col: int | None = None, log: bool = False,
) -> None:
    """Línea horizontal de umbral (tinta neutra) con etiqueta pegada a la línea.

    La etiqueta se coloca a mano porque Plotly ubica mal las anotaciones de add_hline en ejes log.
    """
    kw = {} if row is None else {"row": row, "col": col}
    fig.add_hline(y=y, line=dict(color=theme.ink_secondary, width=1.5, dash="dash"), **kw)
    xname, yname = "x", "y"
    if row is not None:
        sub = fig.get_subplot(row, col)
        xname = sub.xaxis.plotly_name.replace("axis", "")  # 'xaxis2' -> 'x2'
        yname = sub.yaxis.plotly_name.replace("axis", "")
    xref, yref = f"{xname} domain", yname
    fig.add_annotation(x=1, xref=xref, xanchor="right", y=math.log10(y) if log else y, yref=yref,
                       yanchor="bottom", text=text, showarrow=False,
                       font=dict(color=theme.ink_secondary, size=theme.font_size - 1))


def fov_cut_marker(fig: go.Figure, cfg: SimConfig, d_max: float, theme: Theme) -> None:
    """Línea vertical donde el LED sale del FOV (si cae dentro del rango graficado)."""
    d_cut = data.fov_cutoff_distance(cfg)
    if d_cut is not None and d_cut <= d_max:
        fig.add_vline(x=d_cut, line=dict(color=theme.muted, width=1.5, dash="dot"))
        # Etiqueta vertical junto a la línea, solo en el primer panel (y = mitad del panel)
        fig.add_annotation(x=d_cut, xref="x", y=0.5, yref="y domain", text=f"Corte por FOV ({d_cut:.1f} m)",
                           textangle=-90, xanchor="right", showarrow=False,
                           font=dict(color=theme.ink_secondary, size=theme.font_size - 2))


def distance_figure(df: pd.DataFrame, cfg: SimConfig, point: dict, theme: Theme) -> go.Figure:
    """Tres paneles (sin doble eje): BER, outage y SNR contra distancia."""
    target = cfg.experiment.ber_target
    fig = make_subplots(rows=1, cols=3, horizontal_spacing=0.08,
                        subplot_titles=("BER promedio", "Probabilidad de interrupción", "SNR promedio (dB)"))
    c = theme.series[0]
    x = df["distance_m"]
    lw, ms = theme.line_width, theme.marker_size
    fig.add_trace(go.Scatter(x=x, y=data.clip_ber(df["ber_mean"]), mode="lines+markers", name="BER",
                             line=dict(color=c, width=lw), marker=dict(size=ms), showlegend=False,
                             customdata=df["ber_mean"],
                             hovertemplate="d = %{x:.2f} m<br>BER = %{customdata:.2e}<extra></extra>"), 1, 1)
    yerr_hi = df["outage_ci_high"] - df["outage_prob"]
    yerr_lo = df["outage_prob"] - df["outage_ci_low"]
    fig.add_trace(go.Scatter(x=x, y=df["outage_prob"], mode="lines+markers", name="Outage",
                             line=dict(color=c, width=lw), marker=dict(size=ms), showlegend=False,
                             error_y=dict(type="data", array=yerr_hi, arrayminus=yerr_lo, thickness=1, width=3),
                             hovertemplate="d = %{x:.2f} m<br>P_out = %{y:.3f}<extra></extra>"), 1, 2)
    fig.add_trace(go.Scatter(x=x, y=df["snr_db_plot"], mode="lines+markers", name="SNR",
                             line=dict(color=c, width=lw), marker=dict(size=ms), showlegend=False,
                             hovertemplate="d = %{x:.2f} m<br>SNR = %{y:.1f} dB<extra></extra>"), 1, 3)
    # Punto actual
    d0 = point["distance_m"]
    for col, y in ((1, max(point["ber_mean"], data.BER_FLOOR)), (2, point["outage_prob"]), (3, point["snr_db_mean"])):
        fig.add_trace(go.Scatter(x=[d0], y=[y], mode="markers", showlegend=False,
                                 marker=dict(symbol="circle-open", size=ms + 10, color=theme.ink, line=dict(width=3)),
                                 hovertemplate="Punto actual<extra></extra>"), 1, col)
    threshold_line(fig, target, f"BER = {ber_text(target)}", theme, 1, 1, log=True)
    threshold_line(fig, data.snr_threshold_db(target), "γ_th", theme, 1, 3)
    fov_cut_marker(fig, cfg, float(x.max()), theme)
    ber_log_axis(fig, 1, 1)
    fig.update_yaxes(range=[-0.03, 1.05], row=1, col=2)
    fig.update_xaxes(title_text="Distancia d (m)")
    fig = style_figure(fig, theme, title=f"Contra distancia · {data.fov_label(cfg)}", height=380)
    fig.update_annotations(font=dict(size=theme.font_size))
    return fig


def render_link(cfg: SimConfig, theme: Theme) -> None:
    """Dibuja la pestaña Enlace."""
    with st.spinner("Simulando el punto actual…"):
        point = data.link_point(cfg, runner=cached_run)
    target = cfg.experiment.ber_target
    ber, p_out, snr_db = point["ber_mean"], point["outage_prob"], point["snr_db_mean"]
    st.caption(f"Escenario: {data.scenario_label(cfg)} · {cfg.experiment.n_realizations} realizaciones · semilla {cfg.experiment.seed}")

    p_txt, p_dbm = data.format_power(point["p_r_w_mean"])
    snr_status = "ok" if snr_db >= point["snr_th_db"] else "bad"
    cards = [
        kpi_card("SNR eléctrica promedio", f"{snr_db:.1f} dB" if snr_db > -1e9 else "—",
                 f"Umbral γ_th = {point['snr_th_db']:.2f} dB · {data.fov_label(cfg)}", snr_status,
                 "Media lineal de la SNR sobre las realizaciones, expresada en dB."),
        kpi_card("BER promedio", data.format_ber(ber), f"Objetivo ≤ {ber_text(target)}", data.ber_status(ber, target),
                 "Media de Q(√SNR) sobre las realizaciones."),
        kpi_card("Probabilidad de interrupción", f"{p_out:.3f}",
                 f"IC 95 % [{point['outage_ci_low']:.3f}, {point['outage_ci_high']:.3f}]",
                 data.outage_status(p_out),
                 "P(SNR < γ_th). Criterio de color orientativo: ≤ 1 % cumple, ≤ 10 % atención."),
        kpi_card("Potencia recibida promedio", p_txt, p_dbm, None, "Potencia óptica media en el fotodetector."),
    ]
    for col, html in zip(st.columns(4), cards):
        col.markdown(html, unsafe_allow_html=True)

    notes = []
    if cfg.environment.blockage.p_b > 0:
        notes.append("**Bloqueo:** la BER promedio vale ≈ 0.5·p_b por construcción; mira el **outage**.")
    if cfg.environment.dust.model == "fixed" and cfg.environment.dust.beta_per_m > 0:
        notes.append("**Polvo fijo:** sin variabilidad, el outage solo puede ser 0 o 1.")
    if notes and not theme.presentation:
        st.info("  \n".join(notes), icon="ℹ️")

    with st.spinner("Calculando curvas contra distancia…"):
        n_curve = min(cfg.experiment.n_realizations, CURVE_REALIZATIONS)
        df = data.distance_curve(cfg, n_realizations=n_curve, with_wifi=True, runner=cached_run)
    st.plotly_chart(distance_figure(df, cfg, point, theme), config=plotly_config("enlace_vs_distancia"),
                    theme=None, key="fig_link_distance")
    if not theme.presentation:
        st.caption(f"Curvas con {n_curve} realizaciones por punto (barras: IC 95 % de Wilson). "
                   "La SNR no se dibuja donde la BER ya está saturada en 0.5. El círculo marca el punto actual.")

    with st.expander("¿Por qué la referencia E0 cambia con el FOV?"):
        rows = []
        for fov in (60.0, 90.0):
            ref = preset_config("E0")
            p = params_from_config(ref)
            c = apply_params(ref, p)
            c.receiver.fov_deg = fov
            r = data.link_point(c, runner=cached_run)
            rows.append({"FOV (°)": fov, "SNR (dB)": round(r["snr_db_mean"], 2), "BER": data.format_ber(r["ber_mean"])})
        st.table(pd.DataFrame(rows))
        st.markdown(
            "Con el receptor justo debajo del LED (d = 4 m), un FOV mayor **reduce la ganancia del concentrador** "
            "(n²/sin²FOV) y, con el escalado activo, **aumenta la luz ambiental** I_bg ∝ sin²FOV. Por eso los "
            "experimentos que usan FOV = 90° (E1, E2, E5, E6) parten de una SNR de referencia menor. Todas las "
            "tablas y gráficos indican el FOV usado."
        )

    table = df[["distance_m", "fov_deg", "dust_model", "beta_per_m", "p_b", "t_a_c", "p_r_w_mean",
                "snr_db_mean", "ber_mean", "outage_prob", "outage_ci_low", "outage_ci_high"]]
    csv_button(table, "enlace_vs_distancia.csv", "⬇ Datos de las curvas (CSV)", key="dl_link")
