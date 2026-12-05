"""Arranque de la API: python -m servidor [--puerto 8000] [--recarga] [--openapi RUTA]

Si existe interfaz/dist (front compilado), también lo sirve: un solo proceso para la demo.
Con --openapi escribe el esquema OpenAPI en RUTA y termina (de él salen los tipos TypeScript).
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import servidor

# Carpetas vigiladas con --recarga (no la raíz: interfaz/node_modules tiene miles de ficheros)
CARPETAS_RECARGA = ["servidor", "src", "app"]


def exportar_openapi(ruta: Path) -> None:
    from servidor.aplicacion import app

    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(json.dumps(app.openapi(), indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Esquema OpenAPI escrito en {ruta}")


def main() -> None:
    analizador = argparse.ArgumentParser(description="API local del Simulador de Enlace VLC Industrial")
    analizador.add_argument("--puerto", type=int, default=8000)
    analizador.add_argument("--anfitrion", default="127.0.0.1")
    analizador.add_argument("--recarga", action="store_true", help="Recargar al cambiar el código (desarrollo)")
    analizador.add_argument("--openapi", type=Path, metavar="RUTA", help="Escribir el esquema OpenAPI y salir")
    args = analizador.parse_args()

    if args.openapi is not None:
        exportar_openapi(args.openapi)
        return

    import uvicorn

    uvicorn.run(
        "servidor.aplicacion:app", host=args.anfitrion, port=args.puerto, reload=args.recarga,
        reload_dirs=[str(servidor.RAIZ / c) for c in CARPETAS_RECARGA] if args.recarga else None,
        # El proxy de Vite mantiene conexiones abiertas: sin límite, la recarga espera a que se cierren
        timeout_graceful_shutdown=2 if args.recarga else None,
    )


if __name__ == "__main__":
    main()
