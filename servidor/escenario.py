"""Conversión entre los parámetros de la API y SimConfig (vía UIParams de app.core.params)."""

from __future__ import annotations

from copy import deepcopy

from vlc.config import SimConfig

from app.core import data
from app.core.params import UIParams, apply_params, params_from_config

from servidor.campos import MODELOS_POLVO, MODELOS_POLVO_INVERSO
from servidor.modelos import Aviso, ParametrosEscenario

ESCENARIOS_PARTIDA = ("E0", "E6")


class EscenarioDesconocido(KeyError):
    """El preset pedido no existe."""


def config_base(clave: str) -> SimConfig:
    """Plantilla del preset (copia)."""
    try:
        return data.config_preset(clave)
    except KeyError as exc:
        raise EscenarioDesconocido(clave) from exc


def a_config(p: ParametrosEscenario) -> tuple[SimConfig, list[Aviso]]:
    """Parámetros de la API -> SimConfig sin validar, más avisos de conversión (p. ej., d < dz)."""
    base = config_base(p.escenario)
    avisos: list[Aviso] = []
    dz = base.geometry.vertical_separation_m
    distancia = p.distancia_m
    if distancia < dz:
        avisos.append(Aviso(nivel="error", campo="distancia_m", categoria="limite_fisico",
                            mensaje=f"La distancia no puede ser menor que la separación vertical ({dz:g} m)."))
        distancia = dz
    ui = UIParams(
        beta_per_m=p.beta_por_m,
        dust_model=MODELOS_POLVO[p.modelo_polvo],
        sigma_ln=p.sigma_ln,
        beta_max_per_m=p.beta_max_por_m,
        p_b=p.p_b,
        t_a_c=p.t_a_c,
        fov_deg=p.fov_grados,
        lateral_offset_m=0.0,
        p_t_w=p.p_t_w,
        i_bg_ma=p.i_bg_ma,
        n_realizations=p.realizaciones,
        seed=p.semilla,
    ).with_distance(base, distancia)
    return apply_params(base, ui), avisos


def desde_config(cfg: SimConfig, escenario: str) -> ParametrosEscenario:
    """SimConfig -> parámetros de la API (distancia redondeada a 0.01 m)."""
    ui = params_from_config(cfg)
    return ParametrosEscenario(
        escenario=escenario,
        modelo_polvo=MODELOS_POLVO_INVERSO[ui.dust_model],
        beta_por_m=round(ui.beta_per_m, 6),
        sigma_ln=round(ui.sigma_ln, 6),
        beta_max_por_m=round(ui.beta_max_per_m, 6),
        p_b=round(ui.p_b, 6),
        t_a_c=ui.t_a_c,
        fov_grados=ui.fov_deg,
        distancia_m=round(cfg.geometry.distance_m, 2),
        p_t_w=ui.p_t_w,
        i_bg_ma=round(ui.i_bg_ma, 6),
        realizaciones=ui.n_realizations,
        semilla=ui.seed,
    )


def con_realizaciones(cfg: SimConfig, n: int) -> SimConfig:
    """Copia de cfg con otro número de realizaciones."""
    out = deepcopy(cfg)
    out.experiment.n_realizations = int(n)
    return out
