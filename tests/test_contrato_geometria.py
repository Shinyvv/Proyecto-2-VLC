"""El contrato JSON de la geometría (que usa Vitest en el front) debe coincidir con app/core/geometry.py."""

import json
import math
from pathlib import Path
import sys

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent / "contratos"))
from generar_contrato_geometria import ARCHIVO, casos  # noqa: E402


def _iguales(a, b):
    if isinstance(a, float) and isinstance(b, (int, float)):
        return math.isclose(a, b, rel_tol=1e-12, abs_tol=1e-12)
    if isinstance(a, dict):
        return a.keys() == b.keys() and all(_iguales(a[k], b[k]) for k in a)
    if isinstance(a, list):
        return len(a) == len(b) and all(_iguales(x, y) for x, y in zip(a, b))
    return a == b


def test_contrato_al_dia():
    guardado = json.loads(ARCHIVO.read_text(encoding="utf-8"))["casos"]
    actual = casos()
    assert len(guardado) == len(actual) > 100
    for g, a in zip(guardado, actual):
        assert _iguales(g, a), "Contrato desactualizado: ejecuta python tests/contratos/generar_contrato_geometria.py"


def test_contrato_cubre_ambos_lados_del_fov():
    salidas = [c["salida"] for c in casos()]
    assert any(s["dentro_fov"] for s in salidas) and any(not s["dentro_fov"] for s in salidas)
    assert any(s["radio_fov_m"] is None for s in salidas)
    assert any(s["corte_fov_m"] == pytest.approx(s["dz_m"] / math.cos(math.radians(60.0))) for s in salidas
               if s["corte_fov_m"] is not None)
