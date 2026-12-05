"""Pruebas de la API FastAPI (servidor/), incluidos los trabajos con progreso y cancelación."""

import json
import time

import pandas as pd
import pytest
from fastapi.testclient import TestClient

from vlc.config import load_config
from vlc.simulation import run

from app.core.params import config_from_yaml

from servidor.aplicacion import app
from servidor.campos import COLUMNAS


@pytest.fixture(scope="module")
def cliente():
    with TestClient(app) as c:
        yield c


@pytest.fixture(scope="module")
def e0(cliente):
    return cliente.get("/api/escenarios/E0/parametros").json()


def _esperar(cliente, id_trabajo, estados=("terminado", "cancelado", "error"), limite_s=120.0):
    fin = time.monotonic() + limite_s
    while time.monotonic() < fin:
        e = cliente.get(f"/api/trabajos/{id_trabajo}").json()
        if e["estado"] in estados:
            return e
        time.sleep(0.05)
    raise AssertionError(f"El trabajo no llegó a {estados}: {e}")


# --- Escenarios, validación y geometría -------------------------------------------------

def test_salud_y_escenarios(cliente):
    assert cliente.get("/api/salud").json()["estado"] == "ok"
    escenarios = cliente.get("/api/escenarios").json()
    assert [e["clave"] for e in escenarios] == [f"E{i}" for i in range(7)]
    assert {e["clave"] for e in escenarios if e["es_escenario_partida"]} == {"E0", "E6"}
    assert cliente.get("/api/escenarios/E1/parametros").json()["distancia_m"] == pytest.approx(9.0)
    assert cliente.get("/api/escenarios/E9/parametros").status_code == 404


def test_validar_traduce_campos(cliente, e0):
    r = cliente.post("/api/validar", json=dict(e0, p_b=0.2, beta_por_m=0.1)).json()
    assert not r["tiene_errores"]
    por_campo = {a["campo"]: a for a in r["avisos"]}
    assert por_campo["p_b"]["comportamiento"] == "bloqueo"
    assert por_campo["modelo_polvo"]["comportamiento"] == "polvo_fijo"
    r = cliente.post("/api/validar", json=dict(e0, distancia_m=3.0)).json()
    assert r["tiene_errores"] and r["avisos"][0]["campo"] == "distancia_m"


def test_geometria(cliente, e0):
    g = cliente.post("/api/geometria", json=e0).json()
    assert g["distancia_m"] == pytest.approx(4.0) and g["psi_grados"] == pytest.approx(0.0, abs=1e-9)
    assert g["dentro_fov"] and g["corte_fov_m"] == pytest.approx(8.0) and g["t_j_c"] == pytest.approx(85.0)
    g90 = cliente.post("/api/geometria", json=dict(e0, fov_grados=90, distancia_m=9, p_b=0.3)).json()
    assert g90["radio_fov_m"] is None and g90["corte_fov_m"] is None and g90["opacidad_obstaculo"] == 1.0


# --- Punto y curva --------------------------------------------------------------------------

def test_punto_referencia(cliente, e0):
    r = cliente.post("/api/punto", json=e0).json()
    assert r["metricas"]["snr_db_media"] == pytest.approx(43.188, abs=1e-3)
    assert r["estado"] == {"ber": "cumple", "outage": "cumple", "enlace": "cumple"}
    assert r["margen_nominal_db"] == pytest.approx(33.39, abs=0.01)
    assert r["snr_umbral_db"] == pytest.approx(9.80, abs=0.01)
    assert r["distribucion"]["n_total"] == 1000 and not r["vista_previa"]
    assert cliente.post("/api/punto", json=e0).json()["en_cache"]


def test_punto_bloqueo_no_engana_con_el_margen(cliente, e0):
    """Riesgo R1: con p_b = 0.3 el margen nominal es alto, pero el estado del enlace es 'no cumple'."""
    r = cliente.post("/api/punto", json=dict(e0, p_b=0.3)).json()
    assert r["margen_nominal_db"] > 10 and r["estado"]["enlace"] == "no_cumple"


def test_punto_vista_previa(cliente, e0):
    r = cliente.post("/api/punto?vista_previa=true", json=dict(e0, realizaciones=5000)).json()
    assert r["realizaciones_usadas"] == 1000 and r["vista_previa"]
    r = cliente.post("/api/punto?vista_previa=true", json=dict(e0, realizaciones=500)).json()
    assert r["realizaciones_usadas"] == 500 and not r["vista_previa"]


def test_punto_invalido_devuelve_avisos(cliente, e0):
    r = cliente.post("/api/punto", json=dict(e0, fov_grados=0))
    assert r.status_code == 422 and r.json()["detail"]["avisos"][0]["nivel"] == "error"
    assert cliente.post("/api/punto", json=dict(e0, modelo_polvo="otro")).status_code == 422


def test_errores_del_motor_van_a_su_campo(cliente, e0):
    # SimConfig.validate habla con nombres del motor; la API los asocia al control y en español
    casos = {"beta_por_m": -1, "p_b": 1.5, "fov_grados": 0, "p_t_w": 0, "i_bg_ma": -1}
    for campo, valor in casos.items():
        r = cliente.post("/api/validar", json=dict(e0, **{campo: valor})).json()
        errores = [a for a in r["avisos"] if a["nivel"] == "error"]
        assert r["tiene_errores"] and errores[0]["campo"] == campo, campo
        assert "Configuración inválida" not in errores[0]["mensaje"]


def test_curva_y_distancia_segura(cliente, e0):
    r = cliente.post("/api/curva", json=e0).json()
    assert len(r["filas"]) == 15 and r["realizaciones_usadas"] == 300
    assert r["distancia_maxima_segura"] == {"distancia_m": pytest.approx(8.0), "estado": "corte_fov"}
    r = cliente.post("/api/curva", json=dict(e0, fov_grados=90, modelo_polvo="lognormal", beta_por_m=0.2)).json()
    assert r["distancia_maxima_segura"]["estado"] == "cruce"
    assert 5.0 < r["distancia_maxima_segura"]["distancia_m"] < 6.5


def test_csv_con_nombres_originales(cliente, e0):
    r = cliente.post("/api/curva?formato=csv", json=e0)
    assert r.content.startswith(b"\xef\xbb\xbf") and "snr_db_mean" in r.text.splitlines()[0]
    assert "ber_mean" in cliente.post("/api/punto?formato=csv", json=e0).text


def test_region_diferencias(cliente, e0):
    assert not cliente.post("/api/region/diferencias", json=e0).json()["coincide"]
    e5 = cliente.get("/api/escenarios/E5/parametros").json()
    assert cliente.post("/api/region/diferencias", json=e5).json() == {"coincide": True, "diferencias": []}


def test_region_diferencias_por_modo(cliente):
    e5_fijo = dict(cliente.get("/api/escenarios/E5/parametros").json(), modelo_polvo="fijo")
    assert not cliente.post("/api/region/diferencias", json=e5_fijo).json()["coincide"]
    r = cliente.post("/api/region/diferencias?modo_polvo=fijo", json=e5_fijo).json()
    assert r == {"coincide": True, "diferencias": []}
    e5 = cliente.get("/api/escenarios/E5/parametros").json()
    difs = cliente.post("/api/region/diferencias?modo_polvo=fijo", json=e5).json()["diferencias"]
    assert difs == [{"campo": "modelo_polvo", "valor": "lognormal", "referencia": "fijo"}]


def test_curva_analitica(cliente):
    puntos = cliente.get("/api/validacion/curva-analitica?snr_db_min=5&snr_db_max=15&puntos=101").json()
    assert len(puntos) == 101 and puntos[0]["snr_db"] == pytest.approx(5)
    bers = [p["ber"] for p in puntos]
    assert all(a > b for a, b in zip(bers, bers[1:]))  # Q(√SNR) decrece
    cerca = min(puntos, key=lambda p: abs(p["ber"] - 1e-3))
    assert cerca["snr_db"] == pytest.approx(9.8, abs=0.1)  # γth para BER 10⁻³
    assert cliente.get("/api/validacion/curva-analitica?snr_db_min=10&snr_db_max=5").status_code == 422


def test_exportar_yaml(cliente, e0):
    r = cliente.post("/api/configuracion/exportar", json=dict(e0, beta_por_m=0.15))
    assert config_from_yaml(r.text).environment.dust.beta_per_m == pytest.approx(0.15)


# --- Experimentos y precalculados -------------------------------------------------------------

def test_experimentos_y_precalculados(cliente):
    lista = cliente.get("/api/experimentos").json()
    assert [e["clave"] for e in lista] == ["E1", "E2", "E3", "E4", "E5", "E6", "WIFI"]
    assert all(e["precalculos"] for e in lista)
    assert all(e["snr_umbral_db"] == pytest.approx(9.8, abs=0.01) for e in lista)
    e1 = cliente.get("/api/experimentos/E1?modo_polvo=fijo").json()
    assert e1["precalculado"] and len(e1["filas"]) == 39 and e1["filas"][0]["modelo_polvo"] == "fijo"
    e6 = cliente.get("/api/experimentos/E6").json()
    assert [f["caso"] for f in e6["filas"]] == ["referencia", "solo_polvo", "solo_bloqueo", "solo_temperatura", "combinado"]
    assert "E6 Combinado (d=6m)" in cliente.get("/api/resultados/e6.csv").text  # el CSV conserva el informe
    assert len(cliente.get("/api/validacion?bits=100000").json()["filas"]) == 7


def test_resultados_csv_seguro(cliente):
    r = cliente.get("/api/resultados/e3.csv")
    assert r.status_code == 200 and r.text.lstrip("﻿").startswith("experiment,")
    assert cliente.get("/api/resultados/..%2F..%2FREADME.md").status_code == 404
    assert cliente.get("/api/resultados/manifiesto.json").status_code == 404


def test_todas_las_columnas_tienen_traduccion():
    cfg = load_config("config/experiments/e0_baseline.yaml")
    cfg.wifi_comparison.enabled = True
    cfg.experiment.n_realizations, cfg.experiment.n_bits_mc = 5, 2000
    columnas = set(run(cfg, run_mc=True).columns) | {"case"}
    assert columnas <= set(COLUMNAS)


# --- Trabajos ----------------------------------------------------------------------------------

def test_trabajo_reproduce_el_precalculado(cliente):
    t = cliente.post("/api/trabajos", json={"tipo": "experimento", "clave": "E3"}).json()
    assert t["total"] == 13
    assert _esperar(cliente, t["id"])["estado"] == "terminado"
    nuevo = cliente.get(f"/api/trabajos/{t['id']}/resultado").json()
    pre = cliente.get("/api/experimentos/E3").json()
    assert [f["outage"] for f in nuevo["filas"]] == [f["outage"] for f in pre["filas"]]
    csv = cliente.get(f"/api/trabajos/{t['id']}/resultado.csv")
    assert len(pd.read_csv(pd.io.common.StringIO(csv.text.lstrip("﻿")))) == 13


def test_trabajo_eventos_sse(cliente):
    t = cliente.post("/api/trabajos", json={"tipo": "validacion", "bits": 100000}).json()
    eventos = []
    with cliente.stream("GET", f"/api/trabajos/{t['id']}/eventos") as r:
        for linea in r.iter_lines():
            if linea.startswith("event:"):
                eventos.append(linea.split(":", 1)[1].strip())
            if linea.startswith("data:") and eventos[-1] == "fin":
                assert json.loads(linea[5:])["estado"] == "terminado"
                break
    assert eventos[-1] == "fin"


def test_trabajo_region_y_cancelacion(cliente, e0):
    t = cliente.post("/api/trabajos", json={"tipo": "region", "realizaciones": 2000, "parametros": e0}).json()
    assert t["total"] == 304
    _esperar(cliente, t["id"], estados=("en_curso",))
    while cliente.get(f"/api/trabajos/{t['id']}").json()["completados"] < 2:
        time.sleep(0.05)
    assert cliente.delete(f"/api/trabajos/{t['id']}").json()["estado"] in ("cancelando", "cancelado")
    final = _esperar(cliente, t["id"], limite_s=30)
    assert final["estado"] == "cancelado" and final["completados"] < final["total"]
    assert cliente.get(f"/api/trabajos/{t['id']}/resultado").status_code == 409


def test_trabajo_invalido(cliente):
    assert cliente.post("/api/trabajos", json={"tipo": "experimento", "clave": "E9"}).status_code == 422
    assert cliente.post("/api/trabajos", json={"tipo": "region"}).status_code == 422
    beta = cliente.get("/api/escenarios/E0/parametros").json() | {"modelo_polvo": "beta"}
    r = cliente.post("/api/trabajos", json={"tipo": "region", "parametros": beta})
    assert r.status_code == 422 and "Beta" in r.json()["detail"]
    assert cliente.get("/api/trabajos/noexiste").status_code == 404
