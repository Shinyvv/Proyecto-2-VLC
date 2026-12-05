"""Paleta accesible (apta para daltonismo), estilo de figuras Plotly y CSS de la app."""

from __future__ import annotations

from dataclasses import dataclass

import plotly.graph_objects as go
import streamlit as st

# Paleta categórica validada (orden fijo; nunca se cicla). Luz / oscuro.
SERIES_LIGHT = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#6250d6", "#e34948"]
SERIES_DARK = ["#3987e5", "#d95926", "#199e70", "#c98500", "#d55181", "#0ca30c", "#9085e9", "#e66767"]

# Colores de estado (reservados: siempre acompañados de icono + texto)
STATUS = {"ok": "#0ca30c", "warn": "#fab219", "bad": "#d03b3b"}
STATUS_ICON = {"ok": "✅", "warn": "⚠️", "bad": "⛔"}
STATUS_TEXT = {"ok": "Cumple", "warn": "Atención", "bad": "No cumple"}

# Rampa secuencial azul (claro → oscuro) para mapas de calor
SEQ_BLUE = ["#cde2fb", "#9ec5f4", "#6da7ec", "#3987e5", "#256abf", "#184f95", "#0d366b"]


@dataclass(frozen=True)
class Theme:
    """Contexto visual: modo oscuro y modo presentación."""

    dark: bool = False
    presentation: bool = False

    @property
    def series(self) -> list[str]:
        return SERIES_DARK if self.dark else SERIES_LIGHT

    @property
    def ink(self) -> str:
        return "#f0efec" if self.dark else "#0b0b0b"

    @property
    def ink_secondary(self) -> str:
        return "#c3c2b7" if self.dark else "#52514e"

    @property
    def muted(self) -> str:
        return "#898781"

    @property
    def grid(self) -> str:
        return "#2c2c2a" if self.dark else "#e1e0d9"

    @property
    def axis(self) -> str:
        return "#383835" if self.dark else "#c3c2b7"

    @property
    def surface(self) -> str:
        return "#1a1a19" if self.dark else "#fcfcfb"

    @property
    def font_size(self) -> int:
        return 18 if self.presentation else 13

    @property
    def line_width(self) -> float:
        return 3.0 if self.presentation else 2.0

    @property
    def marker_size(self) -> int:
        return 10 if self.presentation else 8


def detect_dark() -> bool:
    """True si Streamlit está en tema oscuro."""
    try:
        return st.context.theme.type == "dark"
    except Exception:  # versiones antiguas o modo sin contexto
        return False


def style_figure(fig: go.Figure, theme: Theme, title: str | None = None, height: int = 420) -> go.Figure:
    """Aplica el estilo común: fondo transparente, ejes discretos, leyenda arriba."""
    fs = theme.font_size
    fig.update_layout(
        title=dict(text=title, font=dict(size=fs + 3, color=theme.ink), x=0.0, xanchor="left") if title else None,
        font=dict(family="system-ui, -apple-system, 'Segoe UI', sans-serif", size=fs, color=theme.ink_secondary),
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(0,0,0,0)",
        height=int(height * (1.15 if theme.presentation else 1.0)),
        margin=dict(l=10, r=10, t=70 if title else 30, b=10),
        legend=dict(orientation="h", yanchor="top", y=-0.18, xanchor="left", x=0.0,
                    font=dict(size=fs, color=theme.ink_secondary), bgcolor="rgba(0,0,0,0)"),
        hoverlabel=dict(font_size=fs),
        hovermode="closest",
    )
    fig.update_xaxes(title_standoff=14, automargin=True)
    fig.update_yaxes(automargin=True)
    fig.update_xaxes(gridcolor=theme.grid, linecolor=theme.axis, zerolinecolor=theme.axis,
                     tickfont=dict(color=theme.muted, size=fs), title_font=dict(size=fs, color=theme.ink_secondary))
    fig.update_yaxes(gridcolor=theme.grid, linecolor=theme.axis, zerolinecolor=theme.axis,
                     tickfont=dict(color=theme.muted, size=fs), title_font=dict(size=fs, color=theme.ink_secondary))
    fig.update_annotations(font=dict(color=theme.ink_secondary))
    return fig


SUPERSCRIPT = str.maketrans("-0123456789", "⁻⁰¹²³⁴⁵⁶⁷⁸⁹")


def pow10_label(exp: int) -> str:
    """Etiqueta '10⁻³' para un exponente entero."""
    return "1" if exp == 0 else "10" + str(exp).translate(SUPERSCRIPT)


def ber_log_axis(fig: go.Figure, row: int | None = None, col: int | None = None, lo_exp: int = -12) -> None:
    """Eje Y logarítmico de BER con marcas legibles 10⁻¹², 10⁻⁹, … 1."""
    exps = list(range(lo_exp, 1, 3))
    if exps[-1] != 0:
        exps.append(0)
    kw = {} if row is None else {"row": row, "col": col}
    fig.update_yaxes(type="log", range=[lo_exp - 0.2, 0.05], tickvals=[10.0 ** e for e in exps],
                     ticktext=[pow10_label(e) for e in exps], **kw)


def ber_text(value: float) -> str:
    """'10⁻³' si el valor es potencia exacta de 10; si no, notación científica."""
    import math
    e = math.log10(value)
    return pow10_label(int(round(e))) if abs(e - round(e)) < 1e-9 else f"{value:.1e}"


def plotly_config(filename: str) -> dict:
    """Configuración de la barra de Plotly: el botón de cámara descarga PNG en alta resolución."""
    return {
        "displaylogo": False,
        "toImageButtonOptions": {"format": "png", "filename": filename, "scale": 2},
        "modeBarButtonsToRemove": ["lasso2d", "select2d"],
    }


def inject_css(theme: Theme) -> None:
    """Estilos de tarjetas de indicadores y del modo presentación."""
    base = """
    <style>
    .kpi-card {border-radius: 12px; padding: 14px 16px; border: 1px solid rgba(128,128,128,0.25);
               border-left-width: 8px; height: 100%;}
    .kpi-label {font-size: 0.85rem; opacity: 0.85; margin-bottom: 4px;}
    .kpi-value {font-size: 2.0rem; font-weight: 700; line-height: 1.15; font-variant-numeric: tabular-nums;}
    .kpi-sub {font-size: 0.85rem; opacity: 0.8; margin-top: 4px;}
    .kpi-status {font-size: 0.85rem; font-weight: 600; margin-top: 6px;}
    .scene-legend span {display:inline-block; margin-right: 14px;}
    </style>
    """
    pres = """
    <style>
    .stMarkdown p, .stMarkdown li, [data-testid="stCaptionContainer"] p,
    [data-testid="stWidgetLabel"] p, [data-testid="stMetricLabel"] p {font-size: 1.15rem !important;}
    [data-testid="stMetricValue"] div {font-size: 2.6rem !important;}
    .kpi-value {font-size: 2.9rem;}
    .kpi-label, .kpi-sub, .kpi-status {font-size: 1.1rem;}
    .stApp h1 {font-size: 3.0rem !important;} .stApp h2 {font-size: 2.1rem !important;}
    .stApp h3 {font-size: 1.6rem !important;}
    button[data-baseweb="tab"] p {font-size: 1.25rem !important;}
    </style>
    """
    st.markdown(base + (pres if theme.presentation else ""), unsafe_allow_html=True)


def kpi_card(label: str, value: str, sub: str, status: str | None, help_text: str = "") -> str:
    """HTML de una tarjeta de indicador con color de estado + icono + texto (no solo color)."""
    if status is None:
        color, status_html = "#898781", ""
        bg = "rgba(137,135,129,0.08)"
    else:
        color = STATUS[status]
        bg = {"ok": "rgba(12,163,12,0.10)", "warn": "rgba(250,178,25,0.14)", "bad": "rgba(208,59,59,0.12)"}[status]
        status_html = f'<div class="kpi-status">{STATUS_ICON[status]} {STATUS_TEXT[status]}</div>'
    title_attr = f' title="{help_text}"' if help_text else ""
    return (
        f'<div class="kpi-card" style="border-left-color:{color}; background:{bg};"{title_attr}>'
        f'<div class="kpi-label">{label}</div><div class="kpi-value">{value}</div>'
        f'<div class="kpi-sub">{sub}</div>{status_html}</div>'
    )
