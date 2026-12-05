# Fase 0. Lectura del repositorio, riesgos, discrepancias y preguntas

Proyecto: nueva interfaz 3D del Simulador de Enlace VLC Industrial.
Estado: pendiente de aprobación. No se ha escrito código de la nueva interfaz.

---

## 1. Qué entendí

### 1.1 Lo que se conserva sin tocar

- **Física en `src/vlc/`.** Cadena completa: `SimConfig` (6 grupos de dataclasses cargados desde YAML con herencia `extends`) -> `run(cfg)` -> `DataFrame` con una fila por punto del barrido. Cada punto ejecuta `n_realizations` realizaciones en un bucle Python (polvo, bloqueo y T_j muestreados; canal Lambertiano; SNR con ruido shot y térmico; BER = Q(sqrt(SNR))), agrega medias y outage con IC de Wilson, y opcionalmente Monte Carlo bit a bit y Wi-Fi. La semilla se reparte por punto con `SeedSequence.spawn`, así que cada punto es reproducible.
- **Lógica pura en `app/core/`** (sin Streamlit): `params.py` (UIParams, RANGES, `validate_params` -> `Issue(level, message)`, YAML), `presets.py`, `geometry.py` (SceneGeometry, conos, polvo visual, obstáculo), `data.py` (punto, curva vs distancia, SWEEPS E1-E5, validación MC, formateo y estados).
- **Pruebas:** pasan todas (`44 passed` en 1.4 s). Ver discrepancia D1 sobre el número.

### 1.2 Lo que depende de Streamlit y hay que sustituir en la API

- `app/cache.py` usa `st.cache_data`: la API necesita su propia caché (misma clave: configuración serializada en JSON ordenado, 256 entradas).
- `app/state.py` usa `st.session_state`: su lógica (preset activo, sincronización d <-> x, restablecer) pasa al cliente.
- `app/components/*`: se reemplazan por completo; de ahí solo se reutilizan reglas (paleta, ejes log, etiquetas) y textos.

### 1.3 Mediciones en este equipo (Windows, sin caché)

| Operación | Tiempo |
|---|---|
| Punto actual, 1000 realizaciones | 0.10 s |
| Punto actual, 5000 realizaciones | 0.38 s |
| Curva vs distancia (15 x 300, con Wi-Fi) | 0.35 s |
| Barrido E5 de la app (304 x 200) | 4.6 s |

### 1.4 Entorno disponible

- Python 3.13.3, Node 24.6.0, npm 11.5.1, pnpm 10.26.2.
- Streamlit 1.67 y Plotly (Python) 7.2 instalados. **FastAPI, Uvicorn: no instalados.**
- **La carpeta no es un repositorio git.**
- La carpeta está dentro de **OneDrive**.

---

## 2. Riesgos detectados

| # | Riesgo | Impacto | Mitigación propuesta |
|---|---|---|---|
| R1 | **El "margen" calculado sobre la SNR media engaña.** Medido: con p_b = 0.3 (sin polvo, d = 6 m), SNR media 23.8 dB, margen +14.1 dB ("Cumple"), pero outage 0.295 ("No cumple") y BER 0.147. La media lineal la dominan las realizaciones no bloqueadas. Como KPI principal mostraría verde un enlace que se cae el 30 % del tiempo. | Alto: contradice el mensaje central del proyecto | Pregunta P6 |
| R2 | **La Región operativa (E5) no es el escenario del usuario.** E5 está calculado con FOV 90°, P_t 1 W, I_bg 1 mA, 25 °C, p_b 0 y polvo lognormal. Marcar ahí "el punto actual" de Explorar (por ejemplo con FOV 60° o p_b 0.2) daría una conclusión falsa, y viola el criterio de aceptación "ningún parámetro que no afecte a la vista sin aviso". | Alto | Pregunta P8 |
| R3 | **Los CSV precalculados no coinciden con las mallas de la app.** `results/data/` usa las mallas de los YAML (E1: 13 puntos; E5: 11 x 11 hasta β = 0.5; E2 solo en modo fijo; E1/E5 solo lognormal), mientras `SWEEPS` usa mallas finas (E1: 39 puntos; E5: 16 x 19 hasta β = 0.3; E2 con 3 valores de β y modo lognormal). Abrir con precalculado y pulsar Recalcular cambiaría la malla y el modo, y "Comparar ambos" no tendría datos. | Medio | Pregunta P7 |
| R4 | **`run()` no admite progreso ni cancelación**, y el bucle Python ocupa el GIL: un recálculo largo en un hilo de FastAPI frenaría las peticiones interactivas (arrastre del receptor). | Medio | Pregunta P9 |
| R5 | **Latencia del KPI al arrastrar.** El criterio exige < 0.3 s sin caché, pero con 5000 realizaciones el punto tarda 0.38 s aquí (el i5 del L480 rinde algo menos). Vectorizar `run_point` cambiaría el orden de las extracciones aleatorias y, por tanto, los resultados: no está permitido. | Medio | Pregunta P11 |
| R6 | **OneDrive + `node_modules`.** Decenas de miles de archivos sincronizándose, bloqueos de archivo (errores EPERM en instalaciones y en Vite) y consumo de cuota. | Medio | Pregunta P13 |
| R7 | **Sin git.** No hay forma limpia de volver atrás entre fases ni de entregar commits (el prompt menciona mensajes de commit). | Medio | Pregunta P12 |
| R8 | **No puedo probar en el equipo objetivo.** Desarrollo en Windows con otra GPU; el rendimiento en Intel UHD 620 con Linux solo se puede estimar (escena con `frameloop="demand"`, DPR 1, sin sombras). | Medio | Te pediré una prueba en el ThinkPad al final de la fase 4. |
| R9 | **Peso de Plotly.** El paquete completo de plotly.js ocupa unos 3.5 MB minimizado; solo se necesitan heatmap, contour y surface. | Bajo | Pregunta P17 |
| R10 | **Dos contextos WebGL** (escena R3F y superficie 3D de Plotly) en la GPU integrada. | Bajo | Están en rutas distintas; la escena se desmonta al salir de Explorar. |

---

## 3. Discrepancias entre el prompt y el código

| # | El prompt dice | El código dice | Propuesta |
|---|---|---|---|
| D1 | "Los 38 tests" | 38 funciones `test_*`, pero pytest recoge **44 casos** (hay pruebas parametrizadas) | Criterio: los 44 casos siguen en verde sin modificar ningún archivo de `tests/` existente. |
| D2 | Margen = SNR - γ_th como KPI principal | La SNR disponible es `snr_db_mean` = 10·log10(media lineal); ver R1 | P6 |
| D3 | Escena de partida "E0 y E6" | Los presets E1-E5 también definen escenarios (d = 9 m, FOV 90°...) y la app actual los ofrece | P14 |
| D4 | E6 "desglose por factor" con una fila "referencia" | En `run_all.py` la fila de referencia de E6 es **d = 4 m con FOV 90°**, no E0 (FOV 60°). SNR distinta. | Rotularla "Referencia (d = 4 m, FOV 90°)" y mover el desglose a `app/core` con un test que reproduzca `e6_summary.csv`. |
| D5 | Wi-Fi y E6 con botón Recalcular | No existen en `SWEEPS`; solo en `run_all.py` | Añadir sus definiciones a `app/core/data.py` (con tests). |
| D6 | Región operativa con "distancia máxima segura para su β" | Se puede obtener de dos fuentes distintas: interpolando el mapa E5 o de la curva vs distancia del escenario actual (que ya se calcula en Explorar) | P8 |
| D7 | Cascada de pérdidas y desglose de ruido "por punto" | Con bloqueo y polvo aleatorio no hay un único valor: la media de `exp(-β·d)` no es `exp(-media(β)·d)`, y las realizaciones bloqueadas tienen P_r = 0 | Calcularlos sobre el **estado nominal** (β medio, sin bloqueo), igual que ya hace la validación Monte Carlo, y rotularlo así. Lo confirmo en P6. |
| D8 | Nombres de parámetros nuevos en español | `src/vlc` está en inglés y no se renombra | Los parámetros nuevos que añada a funciones existentes (por ejemplo, un callback de progreso en `run`) irán en español aunque la función esté en inglés. Ver P9. |
| D9 | Cero emojis en todo lo producido | El documento `docs/proyecto_en_profundidad.md` que escribí antes contiene un emoji y nombra los de la app | Limpiarlo (P20). El README y la app Streamlit los conservan hasta que decidas qué hacer con ella. |
| D10 | Referencia visual Photonova | No la he abierto todavía | La consultaré en la fase 1 con el navegador integrado, solo para extraer patrones. |

---

## 4. Preguntas

Cada pregunta trae opciones y una recomendación (R). Puedes responder "acepto todas las recomendaciones salvo ...".

### Bloque A. Entorno y proceso

**P12. Control de versiones.**
- A (R): `git init` ahora, `.gitignore` (node_modules, caches, dist) y un commit por fase aprobada. Pro: puntos de retorno limpios. Contra: ninguno relevante.
- B: sin git. Contra: no hay vuelta atrás entre fases.

**P13. OneDrive.**
- A (R): mover el proyecto fuera de OneDrive (por ejemplo `C:\dev\VLC`) antes de la fase 3. Pro: instalaciones y Vite estables. Contra: pierdes la copia en la nube (git + un remoto privado lo cubre).
- B: quedarse en OneDrive y pausar la sincronización mientras desarrollas. Contra: es fácil olvidarlo; los bloqueos reaparecen.
- C: quedarse tal cual. Contra: riesgo R6.

**P2. Gestor de paquetes y arranque.**
- Gestor: A (R) npm, viene con Node y no exige instalar nada más en el ThinkPad. B: pnpm, más rápido y ligero en disco, pero hay que instalarlo también en el equipo objetivo.
- Arranque:
  - Desarrollo (R): `npm run dev` en la raíz del front con `concurrently` (lanza Uvicorn y Vite; funciona igual en Windows y Linux, a diferencia de un Makefile).
  - Demo en el ThinkPad (R): un solo proceso, `python -m servidor` (nombre a confirmar), donde FastAPI sirve el front ya compilado. Pro: sin Vite ni Node durante la presentación, menos memoria y un solo comando. Contra: hay que compilar (`npm run build`) tras cada cambio de front.

**P23. Equipo objetivo.** Necesito saber qué hay instalado en el ThinkPad: versión de Python (mínimo 3.10), si tiene Node (solo hace falta si se compila allí) y si tiene internet al menos una vez para `pip install` y `npm install`. Si no lo tendrá, propongo dejar el front compilado dentro del repo y un `requirements.txt` cerrado.

### Bloque B. Métricas y datos (las que más afectan al resultado)

**P6. Indicador principal y "margen".** (riesgo R1)
- A: margen = SNR media - γ_th, como dice el prompt. Contra: verde con 30 % de outage.
- B: margen sobre un percentil bajo de la SNR (por ejemplo el 1 %, "margen al 99 %"). Pro: coherente con el outage. Contra: con p_b >= 0.01 vale menos infinito (realizaciones bloqueadas con SNR = 0), así que se mostraría "sin margen" en casi cualquier escenario con bloqueo.
- C (R): el indicador principal es el **estado del enlace** (el peor entre el estado de la BER y el del outage) mostrando el **outage con su IC**; el **margen nominal** (SNR del estado nominal: β medio, sin bloqueo, menos γ_th) va como dato secundario, rotulado "margen nominal (sin bloqueo)". Pro: nunca contradice al outage; el margen sigue explicando "cuánto aguanta" ante polvo y distancia. Contra: el indicador principal deja de ser un único número en dB.
- En la capa Cobertura de la escena, con C coloreo por outage, y el contorno es la distancia donde el margen nominal = 0 dB.
- Con C, la cascada de pérdidas y el desglose del ruido también se calculan sobre el estado nominal (D7).

**P7. Datos precalculados.** (riesgo R3)
- A: usar `results/data/` tal cual. Contra: mallas gruesas, sin "Comparar ambos", y el gráfico cambia de forma al recalcular.
- B (R): un script nuevo (`precalcular_interfaz.py`) que genere `results/interfaz/*.csv` con las mallas de `SWEEPS`, ambos modos de polvo, las realizaciones por defecto, E6, Wi-Fi y la validación MC con 100 k, 1 M y 3 M bits. `results/data/` no se toca. Pro: precalculado y recalculado coinciden exactamente (misma semilla). Contra: unos minutos de cálculo una vez, y unos cientos de KB más en el repo.

**P8. Región operativa y escenario actual.** (riesgo R2)
- A: mostrar siempre E5 y marcar el punto actual con un `Alert` que liste qué parámetros difieren de E5. Contra: si difieren, el punto no significa nada.
- B: calcular el mapa β x d para el escenario actual (trabajo con progreso; malla 16 x 19 a 200 realizaciones ≈ 4.6 s). Contra: espera cada vez que cambias algo.
- C (R): `ToggleGroup` **"E5 del informe" / "Mi escenario"**. "E5 del informe" está precalculado y solo marca el punto si el resto de parámetros coincide (si no, lo dice y ofrece "Calcular para mi escenario"). "Mi escenario" se calcula bajo demanda con progreso y se guarda en caché. La "distancia máxima segura para tu β" se obtiene siempre de la curva vs distancia del escenario actual, que ya existe y tarda 0.35 s. "Llevar a Explorar" desde una celda solo cambia β y d.

**P11. Latencia al arrastrar.** (riesgo R5)
- A (R): mientras se arrastra, se piden puntos con min(realizaciones, 1000) y, al soltar, el punto completo; la nota del lienzo indica "vista previa con 1000 realizaciones" hasta que llega el definitivo. Pro: cumple < 0.3 s siempre. Contra: un segundo estado que explicar.
- B: limitar el selector a 2000 realizaciones en Explorar. Contra: se pierde la opción 5000.
- C: aceptar ~0.4-0.5 s con 5000. Contra: incumple el criterio.

**P3. Nombres de campos de la API.**
- A: mantener los nombres del DataFrame (`snr_db_mean`, `outage_ci_low`). Pro: sin capa de traducción, coincide con los CSV de `results/data`. Contra: el front, que debe estar en español, mezclaría idiomas.
- B (R): traducir en la capa API con una única tabla de correspondencias probada (`snr_db_media`, `outage_ic_inf`...). Los **CSV descargables conservan los nombres originales** para que sigan siendo compatibles con `results/data` y el notebook. Pro: front coherente con la regla de idioma. Contra: una tabla que mantener.

### Bloque C. Decisiones técnicas

**P9. Progreso y cancelación de trabajos.** (riesgo R4)
- A (R): añadir a `vlc.simulation.run` un parámetro opcional `al_progresar` (callback por punto terminado; puede pedir cancelar). Por defecto `None`, así que el resultado es idéntico (lo garantiza un test que compara con `results/data`). Los trabajos se ejecutan en un **proceso** aparte (`ProcessPoolExecutor`), no en un hilo, para no frenar el arrastre. Progreso por SSE.
- B: reimplementar el bucle de barrido en `app/core` replicando la siembra. Contra: duplica lógica del motor, algo que el prompt prohíbe en espíritu.

**P18. Librerías del front no fijadas por el prompt.**
- Tipos y cliente: (R) `openapi-typescript` + `openapi-fetch` (tipos generados desde el OpenAPI de FastAPI; ligero). Alternativas: `@hey-api/openapi-ts` u `orval` (generan más código, incluidos hooks).
- Peticiones: (R) TanStack Query (cancela la petición anterior, conserva el resultado previo visible y gestiona la caché del cliente).
- Estado del escenario, deshacer/rehacer y A/B: (R) Zustand + `zundo` (historial de deshacer en unas pocas líneas). Alternativa: reducer propio con historial.
- Enrutado: (R) React Router.

**P17. Plotly.** (R) Paquete parcial oficial (`plotly.js/lib/core` + heatmap, contour y surface), cargado de forma diferida: ~1-1.5 MB en lugar de ~3.5 MB. Alternativa: `plotly.js-dist-min` completo, más simple de configurar.

**P24. Control de β con escala no lineal.**
- A (R): un solo `Slider` con transformación (raíz cuadrada: la mitad del recorrido cubre 0-0.125 m⁻¹) más `Input` numérico para el valor exacto. Pro: un control, una lectura. Contra: el recorrido no es lineal (se compensa con marcas en 0.05, 0.1, 0.2, 0.3, 0.5).
- B: dos sliders (grueso y fino). Contra: duplica controles en un panel de 260 px.

### Bloque D. Pendientes listados en el prompt

**P1. Pruebas nuevas.** (los 44 casos actuales siempre en verde)
- (R) pytest de la API (cada endpoint, errores de validación, trabajos con progreso y cancelación) y de las ampliaciones del motor (incluido "sin cambios de resultados" frente a `results/data`).
- (R) Contrato de la geometría: Python genera un JSON con ~50 casos (d, FOV, alturas) desde `app/core/geometry.py` y Vitest comprueba que la versión TypeScript da lo mismo con tolerancia 1e-9.
- (R) Vitest para la lógica del front: formateo (BER "< 1e-12", unidades, superíndices), estados, deshacer/rehacer, detección de "Modificado".
- Playwright para el recorrido de presentación: opcional. (R) Una sola prueba de humo en la fase 7 (recorrer los 7 pasos sin errores). Contra: descarga un navegador de unos 150 MB solo en la máquina de desarrollo.

**P4. Exportar gráficos a PNG.**
- A: no exportar PNG.
- B (R): botón "PNG" junto al botón "CSV" en cada gráfico. Recharts se exporta con `html-to-image` a resolución x2 con fondo del tema; Plotly usa su propia exportación (sin mostrar su barra). Todo local.

**P5. Transiciones de cámara en el recorrido guiado.**
- A: corte directo.
- B (R): transición breve (~400 ms, suavizada) solo al cambiar de paso; ninguna animación en reposo, coherente con "animación mínima". Pro: el público no pierde la orientación espacial. Contra: unas líneas más de código.

**P14. Escenarios de partida.**
- A: solo E0 y E6, como dice el prompt.
- B (R): E0 y E6 en el `Select`; cada experimento ofrece además "Abrir su configuración en Explorar" (por ejemplo, E1 a d = 9 m con FOV 90°); y los estados de Conclusiones aparecen como escenarios con nombre. Pro: los escenarios siguen separados de los experimentos, pero se puede reproducir cualquiera.

**P20. Emojis en el documento que escribí antes.** (R) Quitarlos de `docs/proyecto_en_profundidad.md` al inicio de la fase 1.

**Sin pregunta (decido así salvo que digas lo contrario):** la app Streamlit no se modifica; añado `fastapi`, `uvicorn` y `pydantic` a `requirements.txt` y `pyproject.toml`; la caché de la API replica la de `app/cache.py` (JSON ordenado, 256 entradas) con su indicador "en caché".
