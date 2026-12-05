"""Construcción de planes de ejecución a partir de una solicitud de trabajo (dict serializable)."""

from __future__ import annotations

from app.core import data

from servidor.campos import MODELOS_POLVO
from servidor.escenario import a_config
from servidor.modelos import ParametrosEscenario, SolicitudTrabajo


class SolicitudInvalida(ValueError):
    """La solicitud no describe un trabajo ejecutable."""


def construir_plan(solicitud: dict) -> list[data.CasoPlan]:
    """Plan de app.core.data para un experimento, la validación MC o la región del usuario."""
    s = SolicitudTrabajo.model_validate(solicitud)
    if s.tipo == "experimento":
        if s.clave not in data.EXPERIMENTOS:
            raise SolicitudInvalida(f"Experimento desconocido: {s.clave}")
        modo = MODELOS_POLVO[s.modo_polvo] if s.modo_polvo else None
        return data.plan_experimento(s.clave, modo, s.realizaciones, s.semilla)
    if s.tipo == "validacion":
        return data.plan_validacion(int(s.bits or 1_000_000), s.semilla)
    if s.parametros is None:
        raise SolicitudInvalida("La región necesita los parámetros del escenario")
    cfg, avisos = a_config(ParametrosEscenario.model_validate(s.parametros))
    if any(a.nivel == "error" for a in avisos):
        raise SolicitudInvalida(avisos[0].mensaje)
    cfg.validate()
    return data.plan_region(cfg, int(s.realizaciones or data.EXPERIMENTOS["E5"].realizaciones_defecto))
