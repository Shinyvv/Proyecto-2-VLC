"""El esquema OpenAPI que usa el front (interfaz/src/api/openapi.json) está al día con la API.

Si falla: cd interfaz && npm run api:tipos (regenera openapi.json y esquema.d.ts).
"""

import json
from pathlib import Path

from servidor.aplicacion import app

ESQUEMA = Path(__file__).resolve().parents[1] / "interfaz" / "src" / "api" / "openapi.json"


def test_openapi_del_front_al_dia():
    assert json.loads(ESQUEMA.read_text(encoding="utf-8")) == app.openapi()
