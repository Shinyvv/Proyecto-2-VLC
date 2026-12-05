"""Arranque de la API: python -m servidor [--puerto 8000] [--recarga]

Si existe interfaz/dist (front compilado), también lo sirve: un solo proceso para la demo.
"""

from __future__ import annotations

import argparse


def main() -> None:
    import uvicorn

    analizador = argparse.ArgumentParser(description="API local del Simulador de Enlace VLC Industrial")
    analizador.add_argument("--puerto", type=int, default=8000)
    analizador.add_argument("--anfitrion", default="127.0.0.1")
    analizador.add_argument("--recarga", action="store_true", help="Recargar al cambiar el código (desarrollo)")
    args = analizador.parse_args()
    uvicorn.run("servidor.aplicacion:app", host=args.anfitrion, port=args.puerto, reload=args.recarga)


if __name__ == "__main__":
    main()
