"""Pestaña Barridos: reproduce E1–E5 con puntos concentrados en la zona informativa."""

from __future__ import annotations

import numpy as np
import pandas as pd
import plotly.graph_objects as go
from plotly.subplots import make_subplots
import streamlit as st

from vlc.config import SimConfig

from app.cache import cached_run
from app.components.export import csv_button
from app.components.link import threshold_line
from app.components.theme import ber_log_axis, ber_text, SEQ_BLUE, Theme, plotly_config, style_figure
from app.core import data
from app.state import preset_config

DUST_CHOICES = {"lognormal": "Lognormal (recomendado)", "fixed": "Fijo", "both": "Comparar ambos"}
N_OPTIONS = data.REALIZATION_OPTIONS

DUST_EXPLAIN = (
    "**Fijo:** β es igual en todas las realizaciones, así que todas dan la misma SNR. El outage solo puede "
    "valer 0 (todas sobre el umbral) o 1 (todas bajo el umbral): un escalón sin información intermedia.\n\n"
    "**Lognormal:** β fluctúa alrededor de su media (σ_ln = 0.35), como cambia la concentración de polvo en "
    "el tiempo. Una parte de las realizaciones cae bajo el umbral y el outage crece de forma gradual: es la "
    "curva que permite hablar de *probabilidad* de interrupción.\n\n"
    "**Beta** (barra lateral): β = β_máx·U con U ~ Beta(α, b); su media la fija β_máx, no β, por eso no se "
    "usa en barridos sobre β."
)


def metric_panels(
    series: list[tuple[str, pd.DataFrame, str]],
    x_col: str,
    x_title: str,
    theme: Theme,
    title: str,
    target: float,
    snr_first: bool = False,
) -> go.Figure:
    """Tres paneles (BER, outage, SNR) con una curva por serie; nunca doble eje."""
    names = ["BER promedio", "Probabilidad de interrupción", "SNR promedio (dB)"]
    order = [2, 0, 1] if snr_first else [0, 1, 2]
    fig = make_subplots(rows=1, cols=3, horizontal_spacing=0.08, subplot_titles=[names[i] for i in order])
    col_of = {m: order.index(m) + 1 for m in range(3)}
    lw, ms = theme.line_width, theme.marker_size
    for name, df, color in series:
        df = df.sort_values(x_col)
        x = df[x_col]
        common = dict(mode="lines+markers", line=dict(color=color, width=lw), marker=dict(size=ms), legendgroup=name)
        fig.add_trace(go.Scatter(x=x, y=data.clip_ber(df["ber_mean"]), name=name, customdata=df["ber_mean"],
                                 hovertemplate=f"{name}<br>%{{x}}<br>BER = %{{customdata:.2e}}<extra></extra>",
                                 **common), 1, col_of[0])
        fig.add_trace(go.Scatter(
            x=x, y=df["outage_prob"], name=name, showlegend=False,
            error_y=dict(type="data", array=df["outage_ci_high"] - df["outage_prob"],
                         arrayminus=df["outage_prob"] - df["outage_ci_low"], thickness=1, width=3),
            hovertemplate=f"{name}<br>%{{x}}<br>P_out = %{{y:.3f}}<extra></extra>", **common), 1, col_of[1])
        fig.add_trace(go.Scatter(x=x, y=data.mask_saturated_snr(df), name=name, showlegend=False,
                                 hovertemplate=f"{name}<br>%{{x}}<br>SNR = %{{y:.1f}} dB<extra></extra>",
                                 **common), 1, col_of[2])
    threshold_line(fig, target, f"BER = {ber_text(target)}", theme, 1, col_of[0], log=True)
    threshold_line(fig, data.snr_threshold_db(target), "γ_th", theme, 1, col_of[2])
    ber_log_axis(fig, 1, col_of[0])
    fig.update_yaxes(range=[-0.03, 1.05], row=1, col=col_of[1])
    fig.update_xaxes(title_text=x_title)
    fig = style_figure(fig, theme, title=title, height=400)
    fig.update_annotations(font=dict(size=theme.font_size))
    return fig


def _controls(spec: data.SweepSpec, theme: Theme) -> tuple[str, int]:
    cols = st.columns([2, 1.2, 3])
    mode = "lognormal"
    if spec.uses_dust_mode:
        mode = cols[0].radio("Modo de polvo en el barrido", list(DUST_CHOICES), format_func=DUST_CHOICES.get,
                             horizontal=True, key=f"sw_mode_{spec.key}",
                             help="Lognormal da un outage gradual; con β fijo el outage solo vale 0 o 1.")
    n = cols[1].select_slider("Realizaciones", N_OPTIONS, value=spec.default_realizations,
                              key=f"sw_n_{spec.key}", help="Por punto del barrido. Más = más lento y preciso.")
    if not theme.presentation:
        cols[2].caption(spec.note)
    return mode, int(n)


def _run(base: SimConfig, spec: data.SweepSpec, n: int, mode: str | None, seed: int) -> pd.DataFrame:
    cfg = data.prepare_sweep_config(base, spec, n, dust_model=mode, seed=seed)
    return data.run_sweep(cfg, runner=cached_run)


def render_sweeps(theme: Theme, seed: int) -> None:
    """Dibuja la pestaña Barridos."""
    key = st.segmented_control("Experimento", list(data.SWEEPS), default="E1", key="sweep_choice",
                               format_func=lambda k: data.SWEEPS[k].title, required=True)
    spec = data.SWEEPS[key or "E1"]
    base = preset_config(spec.preset)
    target = base.experiment.ber_target
    mode, n = _controls(spec, theme)
    if spec.uses_dust_mode and not theme.presentation:
        with st.expander("Fijo vs lognormal: ¿por qué cambia el outage?"):
            st.markdown(DUST_EXPLAIN)
    s = theme.series
    modes = ["lognormal", "fixed"] if mode == "both" else [mode]
    mode_name = {"lognormal": "lognormal", "fixed": "fijo"}

    with st.spinner(f"Simulando {spec.title} (se guarda en caché)…"):
        if key == "E1":
            dfs = {m: _run(base, spec, n, m, seed) for m in modes}
            series = [(f"Polvo {mode_name[m]}", dfs[m], s[i]) for i, m in enumerate(modes)]
            title = f"E1 · d = {base.geometry.distance_m:.0f} m · {data.fov_label(base)}"
            fig = metric_panels(series, "beta_per_m", "β medio (m⁻¹)", theme, title, target)
            table = pd.concat(dfs.values(), ignore_index=True)
        elif key == "E2":
            dfs = {m: _run(base, spec, n, m, seed) for m in modes}
            series = []
            for mi, m in enumerate(modes):
                for bi, (beta, sub) in enumerate(dfs[m].groupby("beta_per_m")):
                    color = s[bi] if len(modes) == 1 else s[bi + 3 * mi]
                    label = f"β = {beta:.1f} m⁻¹" + (f" ({mode_name[m]})" if len(modes) > 1 else "")
                    series.append((label, sub, color))
            title = f"E2 · {data.fov_label(base)} · polvo {', '.join(mode_name[m] for m in modes)}"
            fig = metric_panels(series, "distance_m", "Distancia d (m)", theme, title, target)
            table = pd.concat(dfs.values(), ignore_index=True)
        elif key == "E3":
            df = _run(base, spec, n, None, seed)
            fig = blockage_figure(df, base, theme)
            table = df
        elif key == "E4":
            df_a = _run(base, spec, n, None, seed)
            df_b = _run(data.e4_sensitivity_config(base), spec, n, None, seed)
            series = [
                (f"Referencia (d = 4 m, β = 0, {data.fov_label(base)})", df_a, s[0]),
                ("Cerca de la transición (d = 6 m, β = 0.2, FOV = 90°)", df_b, s[1]),
            ]
            fig = metric_panels(series, "t_a_c", "Temperatura ambiente T_a (°C)", theme,
                                "E4 · Sensibilidad a la temperatura", target, snr_first=True)
            table = pd.concat([df_a.assign(caso="referencia"), df_b.assign(caso="transicion")], ignore_index=True)
        else:
            m = "lognormal" if mode == "both" else mode
            df = _run(base, spec, n, m, seed)
            fig = heatmap_figure(df, base, theme, mode_name[m])
            table = df

    st.plotly_chart(fig, config=plotly_config(f"barrido_{key.lower()}"), theme=None, key=f"fig_sweep_{key}")
    if key == "E5" and mode == "both":
        st.caption("El mapa de calor usa el modo lognormal (comparar ambos no aplica a un mapa).")
    if key == "E3" and not theme.presentation:
        st.info("Con bloqueo, la BER promedio vale ≈ 0.5·p_b por construcción (BER = 0.5 mientras la LOS está "
                "cortada), así que no informa sobre el enlace. La métrica informativa es el **outage**.", icon="ℹ️")
    if key == "E4" and not theme.presentation:
        st.caption("La SNR baja ~1.6–1.8 dB entre 25 y 70 °C en ambos casos; solo cerca de la transición se "
                   "nota en la BER. Valores exactos en el CSV.")
    cols = [c for c in ["caso", "distance_m", "fov_deg", "dust_model", "beta_per_m", "p_b", "t_a_c",
                        "snr_db_mean", "ber_mean", "outage_prob", "outage_ci_low", "outage_ci_high"] if c in table]
    csv_button(table[cols], f"barrido_{key.lower()}.csv", key=f"dl_sweep_{key}")


def blockage_figure(df: pd.DataFrame, cfg: SimConfig, theme: Theme) -> go.Figure:
    """E3: outage con IC y referencia P_out = p_b; BER con referencia 0.5·p_b."""
    fig = make_subplots(rows=1, cols=2, horizontal_spacing=0.1,
                        subplot_titles=("Probabilidad de interrupción (métrica informativa)",
                                        "BER promedio (≈ 0.5·p_b por construcción)"))
    c = theme.series[0]
    lw, ms = theme.line_width, theme.marker_size
    fig.add_trace(go.Scatter(
        x=df["p_b"], y=df["outage_prob"], mode="lines+markers", name="Outage simulado (IC 95 %)",
        line=dict(color=c, width=lw), marker=dict(size=ms),
        error_y=dict(type="data", array=df["outage_ci_high"] - df["outage_prob"],
                     arrayminus=df["outage_prob"] - df["outage_ci_low"], thickness=1.2, width=4),
        hovertemplate="p_b = %{x:.3f}<br>P_out = %{y:.3f}<extra></extra>"), 1, 1)
    fig.add_trace(go.Scatter(x=df["p_b"], y=df["p_b"], mode="lines", name="Referencia P_out = p_b",
                             line=dict(color=theme.ink_secondary, dash="dash", width=1.5), hoverinfo="skip"), 1, 1)
    fig.add_trace(go.Scatter(x=df["p_b"], y=df["ber_mean"], mode="lines+markers", name="BER simulada",
                             line=dict(color=theme.series[1], width=lw), marker=dict(size=ms),
                             hovertemplate="p_b = %{x:.3f}<br>BER = %{y:.3e}<extra></extra>"), 1, 2)
    fig.add_trace(go.Scatter(x=df["p_b"], y=0.5 * df["p_b"], mode="lines", name="Referencia 0.5·p_b",
                             line=dict(color=theme.muted, dash="dot", width=1.5), hoverinfo="skip"), 1, 2)
    fig.update_xaxes(title_text="Probabilidad de bloqueo p_b")
    title = f"E3 · d = {cfg.geometry.distance_m:.0f} m · β = 0 · {data.fov_label(cfg)}"
    fig = style_figure(fig, theme, title=title, height=400)
    fig.update_annotations(font=dict(size=theme.font_size))
    return fig


def heatmap_figure(df: pd.DataFrame, cfg: SimConfig, theme: Theme, mode_name: str) -> go.Figure:
    """E5: mapas β × d de log10(BER) y de outage, con la frontera BER = 1e-3."""
    ber = data.heatmap_matrix(df, "ber_mean")
    out = data.heatmap_matrix(df, "outage_prob")
    z_ber = np.log10(np.clip(ber.to_numpy(), data.BER_FLOOR, 0.5))
    x, y = ber.columns.to_numpy(), ber.index.to_numpy()
    scale = [[i / (len(SEQ_BLUE) - 1), c] for i, c in enumerate(SEQ_BLUE)]
    fig = make_subplots(rows=1, cols=2, horizontal_spacing=0.2,
                        subplot_titles=("log₁₀(BER promedio)", "Probabilidad de interrupción"))
    fs = theme.font_size
    fig.add_trace(go.Heatmap(x=x, y=y, z=z_ber, colorscale=scale, zmin=-12, zmax=np.log10(0.5),
                             colorbar=dict(title="log₁₀ BER", x=0.41, len=0.9, tickfont=dict(size=fs)),
                             customdata=ber.to_numpy(),
                             hovertemplate="d = %{x:.2f} m<br>β = %{y:.2f} m⁻¹<br>BER = %{customdata:.2e}<extra></extra>"),
                  1, 1)
    fig.add_trace(go.Heatmap(x=x, y=y, z=out.to_numpy(), colorscale=scale, zmin=0, zmax=1,
                             colorbar=dict(title="P_out", x=1.0, len=0.9, tickfont=dict(size=fs)),
                             hovertemplate="d = %{x:.2f} m<br>β = %{y:.2f} m⁻¹<br>P_out = %{z:.3f}<extra></extra>"),
                  1, 2)
    for col in (1, 2):
        fig.add_trace(go.Contour(x=x, y=y, z=z_ber, showscale=False, hoverinfo="skip",
                                 contours=dict(start=-3, end=-3, size=1, coloring="none", showlabels=True,
                                               labelfont=dict(color=theme.ink, size=fs)),
                                 line=dict(color=theme.ink, width=3), name="Frontera BER = 1e-3",
                                 showlegend=(col == 1)), 1, col)
    fig.update_xaxes(title_text="Distancia d (m)")
    fig.update_yaxes(title_text="β medio (m⁻¹)")
    fig = style_figure(fig, theme, title=f"E5 · región operativa · polvo {mode_name} · {data.fov_label(cfg)}",
                       height=460)
    fig.update_annotations(font=dict(size=fs))
    return fig
