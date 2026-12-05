"""Pruebas de las ampliaciones del motor y de app/core para la interfaz nueva.

Regla común: ninguna ampliación cambia un resultado existente.
"""

from copy import deepcopy
import math
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

from vlc import channel, receiver
from vlc.config import load_config
from vlc.simulation import SimulacionCancelada, ejecutar_punto_con_muestras, run

from app.core import data
from app.core.params import UIParams, apply_params, params_from_config, validate_params

RAIZ = Path(__file__).resolve().parents[1]


def _sin_hash(df: pd.DataFrame) -> pd.DataFrame:
    return df.drop(columns=["git_hash"], errors="ignore").reset_index(drop=True)


def _comparar(a: pd.DataFrame, b: pd.DataFrame) -> None:
    pd.testing.assert_frame_equal(_sin_hash(a), _sin_hash(b), check_dtype=False, rtol=1e-12, atol=0)


@pytest.fixture
def e0():
    return load_config(RAIZ / "config/experiments/e0_baseline.yaml")


# --- Sin cambios en los resultados existentes ---------------------------------------

@pytest.mark.parametrize("yaml_, csv", [("e0_baseline", "e0_baseline"), ("e3_blockage", "e3_blockage")])
def test_run_reproduce_results_data(yaml_, csv):
    df = run(RAIZ / f"config/experiments/{yaml_}.yaml")
    _comparar(df, pd.read_csv(RAIZ / f"results/data/{csv}.csv"))


def test_desglose_e6_reproduce_e6_summary():
    df = data.ejecutar_plan(data.plan_experimento("E6", realizaciones=2000, semilla=42))
    _comparar(df, pd.read_csv(RAIZ / "results/data/e6_summary.csv"))


def test_plan_por_defecto_reproduce_precalculado_e3():
    df = data.ejecutar_plan(data.plan_experimento("E3"))
    _comparar(df, pd.read_csv(RAIZ / "results/interfaz/e3.csv"))


# --- Progreso y cancelación -----------------------------------------------------------

def test_progreso_no_cambia_resultados_y_cuenta_puntos(e0):
    cfg = deepcopy(e0)
    cfg.experiment.n_realizations = 50
    cfg.experiment.sweep = {"p_b": [0.0, 0.1, 0.2]}
    llamadas = []
    con = run(cfg, al_progresar=lambda c, t: llamadas.append((c, t)))
    _comparar(con, run(cfg))
    assert llamadas == [(1, 3), (2, 3), (3, 3)]


def test_cancelacion(e0):
    cfg = deepcopy(e0)
    cfg.experiment.n_realizations = 20
    cfg.experiment.sweep = {"p_b": [0.0, 0.1, 0.2, 0.3]}
    with pytest.raises(SimulacionCancelada):
        run(cfg, al_progresar=lambda c, t: c < 2)


def test_ejecutar_plan_acumula_progreso_entre_casos():
    plan = data.plan_experimento("E4", realizaciones=20)
    vistos = []
    df = data.ejecutar_plan(plan, al_progresar=lambda c, t: vistos.append((c, t)))
    assert vistos[-1] == (20, 20) and [c for c, _ in vistos] == list(range(1, 21))
    assert set(df["case"]) == {"referencia", "transicion"}


# --- Muestras, ruido y pérdidas ---------------------------------------------------------

def test_punto_con_muestras_coincide_con_run(e0):
    cfg = apply_params(e0, replace_params(e0, beta_per_m=0.2, dust_model="lognormal", p_b=0.1, distance=6.0))
    fila, muestras = ejecutar_punto_con_muestras(cfg)
    esperado = run(cfg).iloc[0].to_dict()
    for k, v in esperado.items():
        if k != "git_hash":
            assert fila[k] == pytest.approx(v, rel=1e-12) if isinstance(v, float) else fila[k] == v
    assert len(muestras["snr"]) == cfg.experiment.n_realizations
    umbral = 10 ** (data.snr_threshold_db(1e-3) / 10)
    assert np.mean(muestras["snr"] < umbral) == pytest.approx(fila["outage_prob"])


def test_componentes_ruido_suman_el_total(e0):
    for p_r in (0.0, 1e-7, 5e-6):
        comp = receiver.componentes_ruido(p_r, e0)
        assert comp["total"] == pytest.approx(receiver.noise_variance(p_r, e0)[2], rel=1e-12)
        assert comp["shot_senal"] + comp["shot_fondo"] + comp["termico"] == pytest.approx(comp["total"])


def test_cascada_de_perdidas_cierra(e0):
    cfg = apply_params(e0, replace_params(e0, beta_per_m=0.1, distance=6.0, fov_deg=90.0))
    p = data.perdidas_nominales(cfg)
    suma = p["p_t25_dbm"] + p["termico_db"] + p["geometrico_db"] + p["concentrador_db"] + p["filtro_db"] + p["polvo_db"]
    assert suma == pytest.approx(p["p_r_dbm"], abs=1e-9)
    p_r = channel.gain(cfg, data.estado_nominal(cfg)).P_r
    assert p["p_r_dbm"] == pytest.approx(10 * math.log10(p_r / 1e-3))
    assert p["polvo_db"] == pytest.approx(-10 * math.log10(math.e) * 0.1 * 6.0)


def test_cascada_fuera_del_fov(e0):
    cfg = apply_params(e0, replace_params(e0, distance=9.0))  # FOV 60°: corte a 8 m
    p = data.perdidas_nominales(cfg)
    assert p["fuera_fov"] and p["p_r_dbm"] is None and p["geometrico_db"] is None


def test_margen_nominal(e0):
    assert data.margen_nominal_db(e0) == pytest.approx(33.39, abs=0.01)
    con_bloqueo = apply_params(e0, replace_params(e0, p_b=0.3))
    assert data.margen_nominal_db(con_bloqueo) == pytest.approx(data.margen_nominal_db(e0))
    assert data.margen_nominal_db(apply_params(e0, replace_params(e0, distance=9.0))) is None


def test_distribucion_snr():
    snr = np.array([0.0, 0.0, 5.0, 10.0, 100.0, 1000.0])
    d = data.distribucion_snr(snr, umbral_db=9.8)
    assert d["n_total"] == 6 and d["n_cero"] == 2 and sum(d["conteos"]) == 4
    assert d["n_bajo_umbral"] == 3  # 0, 0 y 5 están por debajo de 9.55 (lineal)
    assert len(d["bordes_db"]) == len(d["conteos"]) + 1


# --- Distancia segura, región y avisos -------------------------------------------------

def test_distancia_maxima_segura():
    df = pd.DataFrame({"distance_m": [4.0, 5.0, 6.0, 7.0], "ber_mean": [1e-9, 1e-5, 1e-1, 1e-6]})
    r = data.distancia_maxima_segura(df, 1e-3)
    assert r["estado"] == "cruce" and r["distancia_m"] == pytest.approx(5.5)  # primer cruce, en log10
    assert data.distancia_maxima_segura(df.assign(ber_mean=1e-9), 1e-3)["estado"] == "todo_seguro"
    assert data.distancia_maxima_segura(df.assign(ber_mean=0.4), 1e-3)["estado"] == "nada_seguro"
    limitado = data.distancia_maxima_segura(df, 1e-3, corte_fov_m=5.2)
    assert limitado == {"distancia_m": 5.2, "estado": "corte_fov"}


def test_diferencias_con_region(e0):
    assert data.diferencias_con_region(data.config_preset("E5")) == []
    campos = {d["campo"] for d in data.diferencias_con_region(e0)}
    assert campos == {"fov_deg", "dust_model"}
    # Comparado con el mapa E5 en modo fijo, E0 (polvo fijo) solo difiere en el FOV
    assert {d["campo"] for d in data.diferencias_con_region(e0, "fixed")} == {"fov_deg"}


def test_region_no_admite_modo_beta():
    cfg = data.config_preset("E5")
    cfg.environment.dust.model = "beta"
    with pytest.raises(ValueError, match="Beta"):
        data.plan_region(cfg)


def test_avisos_con_campo_categoria_y_comportamiento(e0):
    cfg = apply_params(e0, replace_params(e0, p_b=0.2, beta_per_m=0.1, fov_deg=90.0, distance=9.5))
    avisos = validate_params(cfg)
    assert all(a.campo and a.categoria for a in avisos)
    comportamientos = {a.comportamiento for a in avisos if a.comportamiento}
    assert comportamientos == {"polvo_fijo", "bloqueo", "fov"}


def test_planes_cubren_todos_los_experimentos():
    for clave, exp in data.EXPERIMENTOS.items():
        plan = data.plan_experimento(clave, "fixed" if exp.usa_modo_polvo else None, realizaciones=10)
        assert data.puntos_del_plan(plan) > 0
    wifi = data.ejecutar_plan(data.plan_experimento("WIFI", realizaciones=10))
    assert {"wifi_ber_mean", "case"} <= set(wifi.columns) and set(wifi["case"]) == {"limpio", "polvo"}
    assert len(data.plan_region(data.config_preset("E0"))[0].cfg.experiment.sweep["distance_m"]) == 19


# --- Utilidad -----------------------------------------------------------------------------

def replace_params(base, distance=None, **cambios) -> UIParams:
    from dataclasses import replace

    p = replace(params_from_config(base), **cambios)
    return p.with_distance(base, distance) if distance is not None else p
