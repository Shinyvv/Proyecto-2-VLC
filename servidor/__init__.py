"""API local (FastAPI) del Simulador de Enlace VLC Industrial.

Envuelve src/vlc y app/core sin reimplementar la física. Lanzamiento: python -m servidor
"""

from __future__ import annotations

from pathlib import Path
import sys

RAIZ = Path(__file__).resolve().parents[1]
for _ruta in (str(RAIZ / "src"), str(RAIZ)):
    if _ruta not in sys.path:
        sys.path.insert(0, _ruta)

VERSION = "0.1.0"
