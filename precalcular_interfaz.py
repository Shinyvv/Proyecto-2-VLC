"""Genera los resultados precalculados de la interfaz nueva en results/interfaz/.

Usa los mismos planes que la API (app.core.data), con las realizaciones por defecto y la
semilla 42, así que pulsar "Recalcular" con esos valores reproduce exactamente estos archivos.
No modifica results/data/ (los resultados del informe).

Uso:  python precalcular_interfaz.py
"""

from __future__ import annotations

from datetime import datetime, timezone
import json
from pathlib import Path
import sys
import time

RAIZ = Path(__file__).resolve().parent
for ruta in (str(RAIZ / "src"), str(RAIZ)):
    if ruta not in sys.path:
        sys.path.insert(0, ruta)

from app.core import data  # noqa: E402
from vlc.simulation import _get_git_hash  # noqa: E402

DIRECTORIO = RAIZ / "results" / "interfaz"
SEMILLA = 42


def nombre_archivo(clave: str, modo: str | None = None, bits: int | None = None) -> str:
    """Nombre del CSV precalculado para un experimento, modo de polvo o número de bits."""
    if clave == "MC":
        return f"mc_{bits}.csv"
    return f"{clave.lower()}_{modo}.csv" if modo else f"{clave.lower()}.csv"


def tareas() -> list[dict]:
    """Lista de precálculos: un archivo por experimento y modo, y uno por número de bits."""
    out = []
    for clave, exp in data.EXPERIMENTOS.items():
        modos = data.MODOS_POLVO if exp.usa_modo_polvo else [None]
        for modo in modos:
            out.append({"clave": clave, "modo": modo, "realizaciones": exp.realizaciones_defecto,
                        "archivo": nombre_archivo(clave, modo),
                        "plan": data.plan_experimento(clave, modo, exp.realizaciones_defecto, SEMILLA)})
    for bits in data.BITS_VALIDACION:
        out.append({"clave": "MC", "modo": None, "bits": bits, "realizaciones": 1,
                    "archivo": nombre_archivo("MC", bits=bits),
                    "plan": data.plan_validacion(bits, SEMILLA)})
    return out


def main() -> None:
    DIRECTORIO.mkdir(parents=True, exist_ok=True)
    manifiesto = {"semilla": SEMILLA, "git_hash": _get_git_hash(),
                  "fecha": datetime.now(timezone.utc).isoformat(timespec="seconds"), "archivos": {}}
    for t in tareas():
        inicio = time.perf_counter()
        df = data.ejecutar_plan(t["plan"])
        segundos = time.perf_counter() - inicio
        df.to_csv(DIRECTORIO / t["archivo"], index=False)
        manifiesto["archivos"][t["archivo"]] = {
            "clave": t["clave"], "modo": t["modo"], "bits": t.get("bits"),
            "realizaciones": t["realizaciones"], "semilla": SEMILLA,
            "filas": int(len(df)), "segundos": round(segundos, 2),
        }
        print(f"{t['archivo']:24s} {len(df):4d} filas  {segundos:6.1f} s")
    (DIRECTORIO / "manifiesto.json").write_text(json.dumps(manifiesto, indent=2, ensure_ascii=False),
                                                encoding="utf-8")
    print(f"Listo: {len(manifiesto['archivos'])} archivos en {DIRECTORIO}")


if __name__ == "__main__":
    main()
