# Simulador de Enlace VLC Industrial

Simulador de un enlace de luz visible (VLC, OOK-NRZ a 1 Mb/s) en una nave industrial. Evalúa la tasa de error (BER) y la probabilidad de interrupción (outage) frente a cuatro factores:

- **Geometría:** pérdida Lambertiana con línea de vista.
- **Polvo:** extinción de Beer-Lambert, fija, lognormal o Beta.
- **Bloqueo:** aleatorio de la línea de vista (Bernoulli).
- **Temperatura:** degradación térmica del LED y ruido térmico del receptor.

Incluye una comparación parcial con Wi-Fi de 5 GHz. Todo se calcula en local, sin internet ni cuentas.

La interfaz es una web oscura con una escena 3D interactiva:

- **Explorar:** controles, escena y resultados.
- **Región operativa:** mapas β × d.
- **Experimentos:** E1 a E6 y Wi-Fi, precalculados y recalculables.
- **Método:** validación Monte Carlo, supuestos y referencias.
- **Conclusiones:** las cinco recomendaciones con sus cifras.
- **Presentar:** recorrido guiado de 7 pasos para la demo.

## Requisitos

- Python 3.10 o superior.
- Node.js 20.19 o superior (o 22.12 o superior), solo para compilar la interfaz.
- Chrome o Chromium. La interfaz está pensada para 1366 × 768.
- Internet solo la primera vez, para instalar dependencias.

## Puesta en marcha

### Linux (equipo de la demo)

Copia la carpeta del proyecto sin `interfaz/node_modules` y, desde su raíz:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cd interfaz
npm ci
npm run demo
```

`npm run demo` compila la interfaz y arranca el servidor en http://127.0.0.1:8000/. Ábrelo en Chrome (F11 para pantalla completa) y detenlo con Ctrl+C.

Las siguientes veces basta con:

```bash
source .venv/bin/activate
python -m servidor
```

Ese comando, lanzado desde la raíz, sirve la interfaz ya compilada. Tras cambiar el front hay que volver a compilarla con `npm run build`, desde `interfaz/`.

Los scripts de `npm` llaman a `python`: lánzalos con el entorno virtual activado.

### Windows (PowerShell)

```powershell
python -m pip install -r requirements.txt
```

```powershell
cd interfaz; npm ci; npm run demo
```

### Desarrollo

Desde `interfaz/`, `npm run dev` lanza la API con recarga (puerto 8000) y Vite (http://localhost:5173/) a la vez.

| Comando (en `interfaz/`) | Qué hace |
|---|---|
| `npm run dev` | API y front de desarrollo con recarga |
| `npm run build` | Compila la interfaz en `interfaz/dist` |
| `npm run demo` | Compila y arranca el servidor único en el puerto 8000 |
| `npm test` | Pruebas del front (Vitest) |
| `npm run prueba:humo` | Recorre el modo presentación en Chrome (Playwright) |
| `npm run revision` | Revisión en el equipo objetivo: mide los criterios de aceptación y escribe `interfaz/revision/informe.md` |
| `npm run lint` | oxlint |
| `npm run api:tipos` | Regenera los tipos de la API tras cambiar el servidor |

`prueba:humo` y `revision` usan el Chrome instalado y no descargan navegadores:

- con `NAVEGADOR_PRUEBAS=msedge` usan Edge;
- con `RUTA_NAVEGADOR=/usr/bin/chromium` (o la ruta que toque) usan ese ejecutable.

## Pruebas y experimentos (Python)

```bash
python -m pytest -q              # motor, API y contratos
python run_all.py                # regenera results/data/ y results/figures/
python precalcular_interfaz.py   # regenera results/interfaz/ (precalculados de la interfaz, unos 30 s)
```

## Estructura

```
src/vlc/              motor de simulación: transmisor, canal, receptor, métricas (toda la física)
config/               escenario base y experimentos E0 a E6 en YAML
app/core/             lógica sin interfaz: parámetros, presets, geometría y tablas de datos
servidor/             API FastAPI (/api/*); sirve también interfaz/dist
interfaz/             front: React, Vite, TypeScript, shadcn/ui, React Three Fiber, Recharts y Plotly
results/data/         resultados de run_all.py
results/interfaz/     precalculados que abren Experimentos, Región y Método
tests/                pruebas de pytest
docs/                 supuestos, referencias, presentación y documentación del rediseño
notebooks/demo.ipynb  cuaderno con resultados y explorador (ipywidgets)
```

## Documentación

- `docs/assumptions.md` y `docs/references.md`: supuestos del modelo y referencias.
- `docs/presentacion/guion_y_preguntas.md`: guion de la exposición, de la demo y banco de preguntas.
- `docs/presentacion/guion_presentacion.md`: guion alineado con los objetivos, entregables y criterios del enunciado.
- `docs/presentacion/guia_de_uso.md`: guía de uso de la app en palabras simples.
- `docs/presentacion/modulos_y_calculos.md`: qué hace cada módulo y cada cálculo, con ejemplos numéricos, para la defensa.
- `docs/rediseno/`: el rediseño de la interfaz, fase a fase.
  - `decisiones.md`: todas las decisiones tomadas.
  - `fase8_cierre.md`: revisión final y lista de comprobación para el equipo de la demo.

La interfaz anterior en Streamlit se retiró al cerrar el rediseño; sigue en el historial de git.
