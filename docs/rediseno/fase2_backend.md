# Fase 2: backend de la interfaz nueva

Este documento resume lo que añade la fase 2. La física no cambia y las 44 pruebas originales siguen intactas y en verde.

## Cómo arrancarlo

```
pip install -r requirements.txt
python precalcular_interfaz.py        # solo si falta results/interfaz/ (unos 30 s)
python -m servidor                    # http://127.0.0.1:8000, documentación en /docs
python -m servidor --recarga          # desarrollo: recarga al guardar
python -m pytest -q                   # 81 pruebas
```

## Ampliaciones del motor (`src/vlc/`)

Todas son aditivas. Una prueba comprueba que E0, E3 y el desglose de E6 reproducen exactamente `results/data/`.

| Módulo | Añadido | Para qué |
|---|---|---|
| `simulation.py` | `run(..., al_progresar=None)` y `SimulacionCancelada` | Progreso y cancelación cooperativa de los barridos |
| `simulation.py` | `ejecutar_punto_con_muestras` | Histograma de SNR del punto actual |
| `simulation.py` | caché de `_get_git_hash` | Ahorra unos 36 ms por llamada |
| `receiver.py` | `componentes_ruido` | Desglose del ruido: shot de señal, shot de fondo y térmico |
| `channel.py` | `desglose_ganancia_db` | Cascada de pérdidas en dB |

## Ampliaciones de `app/core/`

- `params.py`: cada aviso indica ahora `campo`, `categoria` y `comportamiento`, para colocarlo junto a su control.
- `geometry.py`: `opacidad_obstaculo(p_b)`.
- `data.py` añade:
  - estado y margen nominales (sin bloqueo);
  - distribución de la SNR;
  - distancia máxima segura (primer cruce, con corte en el FOV);
  - diferencias con la región E5;
  - planes por experimento (E1 a E6, Wi-Fi, validación y región del escenario actual);
  - `ejecutar_plan`, con progreso acumulado.

## Precálculo (`results/interfaz/`)

`precalcular_interfaz.py` genera 13 CSV y `manifiesto.json`, que guarda la semilla, las realizaciones, el número de filas y la duración de cada fichero. Los CSV conservan los nombres de columna originales.

## API (`servidor/`)

Los campos de la API están en español y la traducción vive en `servidor/campos.py`. Los CSV que se descargan llevan los nombres originales y BOM UTF-8, para que Excel los abra bien.

| Ruta | Uso |
|---|---|
| `GET /api/salud` | Comprobación del servidor |
| `GET /api/escenarios`, `GET /api/escenarios/{clave}/parametros` | Presets E0 a E6. E0 y E6 son escenarios de partida |
| `POST /api/validar` | Avisos por campo. Los errores devuelven `tiene_errores` |
| `POST /api/geometria` | Datos de la escena 3D (posiciones, ángulos, FOV, opacidades, T_j) |
| `POST /api/punto?vista_previa=&formato=` | Métricas, estado del enlace, pérdidas, ruido e histograma |
| `POST /api/curva?formato=` | Curva BER y outage frente a distancia, y distancia máxima segura |
| `POST /api/region/diferencias` | Diferencias entre "Mi escenario" y E5 |
| `POST /api/configuracion/exportar` | YAML compatible con `load_config` |
| `GET /api/experimentos`, `GET /api/experimentos/{clave}?modo_polvo=` | Fichas y resultados precalculados |
| `GET /api/validacion?bits=` | Validación Monte Carlo precalculada |
| `GET /api/resultados/{nombre}` | CSV precalculado (solo los nombres del manifiesto) |
| `POST /api/trabajos`, `GET` o `DELETE /api/trabajos/{id}` | Recalcular: lanzar, consultar y cancelar |
| `GET /api/trabajos/{id}/eventos` | Progreso por SSE (eventos `progreso` y `fin`) |
| `GET /api/trabajos/{id}/resultado`, `.../resultado.csv` | Resultado de un trabajo terminado |

Detalles de comportamiento:

- **Configuración inválida.** Devuelve 422 con `detail.avisos`, que tiene el mismo formato que `/api/validar`.
- **Vista previa.** `vista_previa=true` limita las realizaciones a 1000 mientras se arrastra; la petición final usa las del usuario.
- **Caché.** Es LRU de 256 entradas, y la clave es la configuración completa. Una petición repetida responde con `en_cache: true`.
- **Trabajos.** Se ejecutan en un único proceso aparte, ya arrancado, para no competir por el GIL con el arrastre del receptor. La cancelación es cooperativa: se detiene tras el punto en curso. Si el proceso muere, se recrea una vez.

## Tiempos medidos (portátil de desarrollo, no la L480)

| Operación | Tiempo |
|---|---|
| Punto E0 con 1000 realizaciones | unos 150 ms la primera vez; casi nada desde la caché |
| Curva de 15 distancias con 300 realizaciones | unos 580 ms |
| Recalcular E3 (13 puntos, 2000 realizaciones) | unos 2 s |

## Pruebas nuevas

| Fichero | Pruebas | Qué cubren |
|---|---|---|
| `tests/test_ampliaciones.py` | 17 | Resultados existentes sin cambios, progreso, cancelación, cascadas, margen, distribución, distancia segura, avisos y planes |
| `tests/test_contrato_geometria.py` | 2 | El contrato `tests/contratos/geometria.json` (238 casos) está al día y cubre ambos lados del FOV. El front lo usará con Vitest |
| `tests/test_api.py` | 18 | Rutas, 422, traducciones, CSV con BOM y nombres originales, rutas maliciosas, YAML de ida y vuelta, y trabajos (resultado igual al precálculo, SSE y cancelación) |

## Pendiente conocido

- Starlette avisa de que `httpx` está obsoleto para `TestClient`. Es solo un aviso y no afecta a nada.
- Los tiempos en la L480 se medirán en la fase 3, cuando conozca su entorno de Python y Node.
