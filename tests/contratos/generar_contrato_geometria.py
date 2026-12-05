"""Genera tests/contratos/geometria.json: casos de referencia de la geometría determinista.

La interfaz porta a TypeScript solo esta geometría (d, φ, ψ, dentro del FOV y del cono, radios y
corte por FOV) para que el arrastre del receptor responda al instante. Vitest compara la versión
TypeScript con estos casos; tests/test_contrato_geometria.py comprueba que el JSON está al día.

Uso:  python tests/contratos/generar_contrato_geometria.py
"""

from __future__ import annotations

import json
import math
from pathlib import Path
import sys

RAIZ = Path(__file__).resolve().parents[2]
for ruta in (str(RAIZ / "src"), str(RAIZ)):
    if ruta not in sys.path:
        sys.path.insert(0, ruta)

from vlc.config import load_config  # noqa: E402

from app.core import data  # noqa: E402
from app.core.geometry import scene_geometry  # noqa: E402

ARCHIVO = Path(__file__).resolve().parent / "geometria.json"
TOLERANCIA_FRONTERA_GRADOS = 1e-6  # se omiten casos con ψ o φ justo en el límite (ambiguos en coma flotante)


def _caso(cfg) -> dict:
    g = scene_geometry(cfg)
    return {
        "entrada": {
            "tx_m": list(cfg.geometry.tx_position_m),
            "altura_rx_m": cfg.geometry.rx_height_m,
            "desplazamiento_m": cfg.geometry.rx_lateral_offset_m,
            "semiangulo_grados": cfg.transmitter.half_angle_deg,
            "fov_grados": cfg.receiver.fov_deg,
        },
        "salida": {
            "dz_m": g.dz_m,
            "distancia_m": g.distance_m,
            "phi_grados": g.phi_deg,
            "psi_grados": g.psi_deg,
            "dentro_fov": g.in_fov,
            "dentro_cono": g.in_half_power_cone,
            "radio_huella_m": g.half_power_radius_m,
            "radio_fov_m": g.fov_radius_m if math.isfinite(g.fov_radius_m) else None,
            "corte_fov_m": data.fov_cutoff_distance(cfg),
        },
    }


def casos() -> list[dict]:
    """Malla de desplazamientos, FOV, semiángulos y alturas del receptor."""
    out = []
    for altura in (1.0, 1.5):
        for semiangulo in (30.0, 60.0):
            for fov in (10.0, 30.0, 45.0, 60.0, 75.0, 90.0):
                for x in (0.0, 0.5, 1.0, 2.0, 3.3, 4.0, 5.5, 6.93, 8.06, 10.0):
                    cfg = load_config(RAIZ / "config" / "base.yaml")
                    cfg.geometry.rx_height_m = altura
                    cfg.transmitter.half_angle_deg = semiangulo
                    cfg.receiver.fov_deg = fov
                    cfg.geometry.rx_lateral_offset_m = x
                    angulo = math.degrees(math.atan2(x, cfg.geometry.vertical_separation_m))
                    if min(abs(angulo - fov), abs(angulo - semiangulo)) < TOLERANCIA_FRONTERA_GRADOS:
                        continue
                    out.append(_caso(cfg))
    return out


def main() -> None:
    ARCHIVO.write_text(json.dumps({"version": 1, "casos": casos()}, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"{ARCHIVO}: {len(casos())} casos")


if __name__ == "__main__":
    main()
