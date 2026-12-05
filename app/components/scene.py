"""Pestaña Escenario: vista lateral y superior de la nave con LED, conos, rayo, polvo y bloqueo."""

from __future__ import annotations

import math

import plotly.graph_objects as go
import streamlit as st

from vlc.config import SimConfig

from app.components.theme import STATUS, Theme, plotly_config, style_figure
from app.core.geometry import (
    SceneGeometry, cone_polygon, dust_particles, dust_visual, obstacle_rect, scene_geometry,
)
from app.core.params import beta_mode_mean

DUST_COLOR_LIGHT = "#9c7a4f"
DUST_COLOR_DARK = "#c9a67a"


def _rgba(hex_color: str, alpha: float) -> str:
    h = hex_color.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return f"rgba({r},{g},{b},{alpha:.3f})"


def effective_beta(cfg: SimConfig) -> float:
    """β medio que se representa visualmente (en modo Beta, su media)."""
    d = cfg.environment.dust
    return beta_mode_mean(cfg) if d.model == "beta" else d.beta_per_m


def side_view_figure(cfg: SimConfig, geo: SceneGeometry, theme: Theme) -> go.Figure:
    """Corte vertical x–z que contiene al LED y al receptor."""
    fig = go.Figure()
    c_led = theme.series[3]   # amarillo
    c_fov = theme.series[0]   # azul
    dust_c = DUST_COLOR_DARK if theme.dark else DUST_COLOR_LIGHT
    room = geo.room_side
    beta = effective_beta(cfg)
    p_b = cfg.environment.blockage.p_b

    # Polvo: neblina + partículas (densidad y opacidad crecen con β)
    n_part, op = dust_visual(beta)
    if n_part:
        fig.add_shape(type="rect", x0=room.xmin, x1=room.xmax, y0=room.zmin, y1=room.zmax,
                      fillcolor=_rgba(dust_c, 0.30 * op), line_width=0, layer="below")
        xs, zs = dust_particles(n_part, room)
        fig.add_trace(go.Scatter(x=xs, y=zs, mode="markers", name=f"Polvo (β̄ = {beta:.3f} m⁻¹)",
                                 marker=dict(size=4, color=dust_c, opacity=op), hoverinfo="skip"))

    # Cono de emisión del LED (semiángulo de media potencia)
    xs, zs = cone_polygon((geo.tx_x, geo.tx_z), geo.half_angle_deg, room, downward=True)
    fig.add_trace(go.Scatter(x=xs, y=zs, mode="lines", fill="toself", fillcolor=_rgba(c_led, 0.18),
                             line=dict(color=c_led, width=1.5, dash="dash"),
                             name=f"Cono del LED (±{geo.half_angle_deg:.0f}°)", hoverinfo="name"))

    # FOV del receptor
    xs, zs = cone_polygon((geo.rx_x, geo.rx_z), geo.fov_deg, room, downward=False)
    fig.add_trace(go.Scatter(x=xs, y=zs, mode="lines", fill="toself", fillcolor=_rgba(c_fov, 0.12),
                             line=dict(color=c_fov, width=1.5, dash="dot"),
                             name=f"FOV del receptor (±{geo.fov_deg:.0f}°)", hoverinfo="name"))

    # Obstáculo móvil (opacidad ∝ p_b)
    if p_b > 0:
        ob = obstacle_rect(geo)
        alpha = 0.25 + 0.75 * min(p_b / 0.3, 1.0)
        fig.add_trace(go.Scatter(
            x=[ob.xmin, ob.xmax, ob.xmax, ob.xmin, ob.xmin], y=[ob.zmin, ob.zmin, ob.zmax, ob.zmax, ob.zmin],
            fill="toself", mode="lines", line=dict(color=theme.ink_secondary, width=1),
            fillcolor=_rgba("#6b6a66", 0.55 * alpha),
            fillpattern=dict(shape="/", fgcolor=theme.ink_secondary, fgopacity=alpha, solidity=0.3),
            name=f"Obstáculo móvil (p_b = {p_b:.2f})",
            hovertemplate=f"Bloquea la LOS el {100 * p_b:.0f} % del tiempo<extra></extra>",
        ))

    # Rayo LOS
    ray_status = "ok" if geo.in_fov else "bad"
    ray_name = "Rayo LOS (dentro del FOV)" if geo.in_fov else "Rayo LOS (fuera del FOV: no detectado)"
    fig.add_trace(go.Scatter(
        x=[geo.tx_x, geo.rx_x], y=[geo.tx_z, geo.rx_z], mode="lines",
        line=dict(color=STATUS[ray_status], width=theme.line_width + 1, dash="solid" if geo.in_fov else "dash"),
        name=ray_name,
        hovertemplate=(f"d = {geo.distance_m:.2f} m<br>φ (emisión) = {geo.phi_deg:.1f}°<br>"
                       f"ψ (incidencia) = {geo.psi_deg:.1f}°<extra></extra>"),
    ))

    # Suelo, techo, LED y receptor
    fig.add_shape(type="line", x0=room.xmin, x1=room.xmax, y0=0, y1=0, line=dict(color=theme.ink_secondary, width=3))
    fig.add_shape(type="line", x0=room.xmin, x1=room.xmax, y0=geo.ceiling_m, y1=geo.ceiling_m,
                  line=dict(color=theme.ink_secondary, width=3))
    fig.add_shape(type="line", x0=geo.rx_x, x1=geo.rx_x, y0=0, y1=geo.rx_z, line=dict(color=theme.muted, width=2))
    fig.add_trace(go.Scatter(x=[geo.tx_x], y=[geo.tx_z], mode="markers+text", text=["LED"],
                             textposition="top center", textfont=dict(color=theme.ink),
                             marker=dict(symbol="diamond", size=theme.marker_size + 8, color=c_led,
                                         line=dict(color=theme.ink, width=1)),
                             name="LED", showlegend=False,
                             hovertemplate=f"LED a {geo.tx_z:.1f} m<extra></extra>"))
    fig.add_trace(go.Scatter(x=[geo.rx_x], y=[geo.rx_z], mode="markers+text", text=["Receptor"],
                             textposition="bottom right", textfont=dict(color=theme.ink),
                             marker=dict(symbol="square", size=theme.marker_size + 6, color=c_fov,
                                         line=dict(color=theme.ink, width=1)),
                             name="Receptor", showlegend=False,
                             hovertemplate=f"Receptor a {geo.rx_z:.1f} m, x = {geo.lateral_offset_m:.2f} m<extra></extra>"))
    xm, zm = 0.5 * (geo.tx_x + geo.rx_x), 0.5 * (geo.tx_z + geo.rx_z)
    fig.add_annotation(x=xm, y=zm, text=f"d = {geo.distance_m:.2f} m", showarrow=False,
                       xshift=40, yshift=12, font=dict(size=theme.font_size, color=theme.ink),
                       bgcolor=_rgba(theme.surface, 0.8))

    span_lo = min(geo.tx_x, geo.rx_x) - 3.0
    span_hi = max(geo.tx_x, geo.rx_x) + 3.0
    fig.update_xaxes(range=[max(room.xmin, span_lo), min(room.xmax, span_hi)], title="Posición horizontal x (m)")
    fig.update_yaxes(range=[-0.3, geo.ceiling_m + 0.6], title="Altura z (m)", scaleanchor="x", scaleratio=1)
    return style_figure(fig, theme, title=f"Vista lateral · FOV = {geo.fov_deg:.0f}°", height=430)


def top_view_figure(cfg: SimConfig, geo: SceneGeometry, theme: Theme) -> go.Figure:
    """Planta de la nave a la altura del receptor."""
    fig = go.Figure()
    c_led = theme.series[3]
    c_fov = theme.series[0]
    dust_c = DUST_COLOR_DARK if theme.dark else DUST_COLOR_LIGHT
    room = geo.room_top
    beta = effective_beta(cfg)

    n_part, op = dust_visual(beta)
    fig.add_shape(type="rect", x0=room.xmin, x1=room.xmax, y0=room.zmin, y1=room.zmax,
                  line=dict(color=theme.ink_secondary, width=2),
                  fillcolor=_rgba(dust_c, 0.30 * op) if n_part else "rgba(0,0,0,0)", layer="below")
    if n_part:
        xs, ys = dust_particles(n_part, room, seed=11)
        fig.add_trace(go.Scatter(x=xs, y=ys, mode="markers", name="Polvo", showlegend=False,
                                 marker=dict(size=4, color=dust_c, opacity=op), hoverinfo="skip"))

    r_hp = geo.half_power_radius_m
    fig.add_shape(type="circle", x0=geo.tx_x - r_hp, x1=geo.tx_x + r_hp, y0=geo.tx_y - r_hp, y1=geo.tx_y + r_hp,
                  line=dict(color=c_led, width=2, dash="dash"), fillcolor=_rgba(c_led, 0.15))
    fig.add_trace(go.Scatter(x=[None], y=[None], mode="lines", line=dict(color=c_led, dash="dash"),
                             name=f"Huella de media potencia (r = {r_hp:.1f} m)"))
    r_fov = geo.fov_radius_m
    if math.isfinite(r_fov):
        fig.add_shape(type="circle", x0=geo.tx_x - r_fov, x1=geo.tx_x + r_fov,
                      y0=geo.tx_y - r_fov, y1=geo.tx_y + r_fov, line=dict(color=c_fov, width=2, dash="dot"))
        fov_name = f"Zona donde el LED entra en el FOV (r = {r_fov:.1f} m)"
    else:
        fov_name = "FOV = 90°: el LED entra en el FOV en toda la nave"
    fig.add_trace(go.Scatter(x=[None], y=[None], mode="lines", line=dict(color=c_fov, dash="dot"), name=fov_name))

    ray_color = STATUS["ok" if geo.in_fov else "bad"]
    fig.add_trace(go.Scatter(x=[geo.tx_x, geo.rx_x], y=[geo.tx_y, geo.rx_y], mode="lines",
                             line=dict(color=ray_color, width=theme.line_width + 1), name="Proyección del rayo",
                             showlegend=False, hoverinfo="skip"))
    fig.add_trace(go.Scatter(x=[geo.tx_x], y=[geo.tx_y], mode="markers+text", text=["LED"], textposition="top center",
                             textfont=dict(color=theme.ink),
                             marker=dict(symbol="diamond", size=theme.marker_size + 8, color=c_led,
                                         line=dict(color=theme.ink, width=1)),
                             showlegend=False, hovertemplate="LED (techo)<extra></extra>"))
    fig.add_trace(go.Scatter(x=[geo.rx_x], y=[geo.rx_y], mode="markers+text", text=["Receptor"],
                             textposition="bottom center", textfont=dict(color=theme.ink),
                             marker=dict(symbol="square", size=theme.marker_size + 6, color=c_fov,
                                         line=dict(color=theme.ink, width=1)),
                             showlegend=False,
                             hovertemplate=f"x = {geo.lateral_offset_m:.2f} m del LED<extra></extra>"))
    fig.update_xaxes(range=[room.xmin - 0.5, room.xmax + 0.5], title="x (m)")
    fig.update_yaxes(range=[room.zmin - 0.5, room.zmax + 0.5], title="y (m)", scaleanchor="x", scaleratio=1)
    return style_figure(fig, theme, title="Vista superior (plano del receptor)", height=430)


def render_scene(cfg: SimConfig, theme: Theme) -> None:
    """Dibuja la pestaña Escenario."""
    geo = scene_geometry(cfg)
    p_b = cfg.environment.blockage.p_b
    beta = effective_beta(cfg)

    cols = st.columns(5)
    cols[0].metric("Distancia d", f"{geo.distance_m:.2f} m", help="Distancia en línea recta LED–fotodetector.")
    cols[1].metric("Ángulo de incidencia ψ", f"{geo.psi_deg:.1f}°",
                   help="Ángulo entre el rayo y la normal del receptor. Debe ser ≤ FOV.")
    cols[2].metric("FOV", f"{geo.fov_deg:.0f}°", help="Semiángulo de visión del receptor.")
    cols[3].metric("Polvo β̄", f"{beta:.3f} m⁻¹",
                   help=f"Atenuación por polvo sobre el trayecto: exp(−β·d) = {math.exp(-beta * geo.distance_m):.3f}")
    cols[4].metric("Bloqueo p_b", f"{p_b:.2f}", help="Fracción esperada de realizaciones con la LOS bloqueada.")

    if not geo.in_fov:
        st.error(f"⛔ El rayo llega con ψ = {geo.psi_deg:.1f}° > FOV = {geo.fov_deg:.0f}°: el receptor no ve al LED.")

    left, right = st.columns([1.35, 1])
    with left:
        st.plotly_chart(side_view_figure(cfg, geo, theme), config=plotly_config("escenario_lateral"),
                        theme=None, key="fig_side")
    with right:
        st.plotly_chart(top_view_figure(cfg, geo, theme), config=plotly_config("escenario_superior"),
                        theme=None, key="fig_top")
    if not theme.presentation:
        st.caption(
            "La densidad y opacidad de las partículas crecen con β (escala visual hasta 0.5 m⁻¹). "
            "La opacidad del obstáculo crece con p_b. Para el dibujo se supone el LED en el centro de la nave "
            f"({cfg.geometry.room_length_m:g} × {cfg.geometry.room_width_m:g} m). Pasa el cursor sobre el rayo "
            "para ver d, φ y ψ."
        )
