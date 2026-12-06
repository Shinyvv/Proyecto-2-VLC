# Fase 8: Cierre

Esta fase cierra el rediseño:

- la app Streamlit queda retirada;
- el README raíz explica cómo arrancar la interfaz nueva;
- las decisiones de todas las fases están reunidas en `decisiones.md`;
- un script mide los criterios de aceptación en el equipo de la demo.

## Lo que cambia

- **App Streamlit retirada.**
  - Se borran `app/app.py`, `app/state.py`, `app/cache.py` y `app/components/`.
  - Salen `streamlit` y `plotly` (Python, que solo usaban esos componentes) de `requirements.txt` y `pyproject.toml`.
  - Se borra su configuración de arranque en `.claude/launch.json`.
  - Se conserva `app/core/`: lo usan la API y `precalcular_interfaz.py`, y lo cubren sus pruebas.
  - Todo sigue en el historial de git.
- **Referencias actualizadas.**
  - Cabeceras de `app/` y comentarios que la nombraban.
  - Una nota al principio de `docs/proyecto_en_profundidad.md`.
  - En `docs/presentacion/guion_y_preguntas.md`, la preparación y la tabla de la demo (sección 3) usan ahora el recorrido guiado. Los pasos 6 y 7 quedan como opcionales, porque la demo dura 3:40 y esos temas están en las diapositivas. Se ajustan también el checklist del día y la respuesta E4.
- **README raíz reescrito.** Incluye:
  - requisitos;
  - puesta en marcha en Linux (con entorno virtual) y en Windows;
  - desarrollo, con la tabla de comandos;
  - pruebas en Python, estructura y documentación.

  Ya no menciona Streamlit, así que desaparece el único emoji que quedaba en el repositorio.
- **`docs/rediseno/decisiones.md`.** Reúne todas las decisiones por tema, quién las tomó y en qué fase.
- **`npm run revision`** (`e2e/revision.spec.ts`, `playwright.revision.config.ts`):
  - Compila y arranca la demo, o reutiliza la que esté en marcha.
  - Abre Chrome con ventana a 1366 × 650 (lo que Chrome deja a la página en una pantalla de 768).
  - Mide los criterios de aceptación medibles y escribe `interfaz/revision/informe.md` (ignorado por git) con el navegador y la gráfica WebGL detectados.
  - Falla si algún criterio no se cumple, pero escribe el informe igualmente.
  - Usa una semilla aleatoria para que ningún punto salga de la caché del servidor.
- **Navegador de las pruebas.** Además de `NAVEGADOR_PRUEBAS`, ahora vale `RUTA_NAVEGADOR`, para equipos con Chromium en lugar de Chrome.
- **Prueba de humo.** Ahora espera a que responda la API, no solo Vite. Arrancando en frío fallaba porque empezaba antes de que la API estuviera lista.

## Revisión contra los criterios de aceptación (prompt, sección 13)

Revisado aquí, en la build de producción a 1366 × 650 con Edge sin ventana. Este PC tiene una GTX 1660 Ti, así que la fluidez real hay que medirla en el ThinkPad.

| Criterio | Estado | Cómo se comprobó |
|---|---|---|
| Guion de demo con 4 cambios de vista manuales como mucho | Cumple (2) | Prueba de Vitest sobre el guion; recorrido guiado de la fase 7 |
| Aviso cuando un parámetro no afecta a la vista que se mira | Cumple | Aviso de alcance en cada experimento y en Método; aviso de diferencias en Región; nota de cabecera en Conclusiones (fases 5 y 6) |
| Punto actual en la región segura en menos de 10 s desde Explorar | Cumple (0.95 s) | `npm run revision` |
| Explorar sin scroll, con escena, controles y resultados a la vez | Cumple | `npm run revision`: 0 px de scroll y los tres paneles visibles |
| Arrastrar actualiza d y ψ al instante y los KPI en menos de 0.3 s sin caché | Cumple (mediana 124 ms, máximo 132 ms) | `npm run revision`, con 8 puntos nuevos; d y ψ se calculan en el cliente (fase 4) |
| Interacción 3D fluida en el ThinkPad L480 | **Pendiente del ThinkPad** | Aquí, 60 fps y p95 de 17 ms al girar; en la UHD 620 lo dirá `npm run revision` |
| Nada de más de 0.5 s sin indicador; nada de más de 5 s sin acción explícita, progreso y cancelar | Cumple | Esqueletos y atenuado; Recalcular con estimación, progreso y Cancelar; precarga del recorrido con progreso (fases 4, 5 y 7) |
| Confirmación al cambiar de escenario con cambios; deshacer/rehacer | Cumple | Pruebas de Vitest y navegador (fases 4 y 7) |
| E6, Wi-Fi y las 5 recomendaciones presentes | Cumple | Experimentos y Conclusiones (fases 5 y 6) |
| Los tres comportamientos no intuitivos con el mismo componente, junto al dato, sin duplicados | Cumple | `TarjetaComportamiento`, una vez por vista junto al KPI o gráfico afectado (fases 4 y 5) |
| Errores de validación junto al control, sin vaciar la app | Cumple | "Mostrando el último estado válido" y avisos por campo (fase 4) |
| BER en log con piso 10⁻¹², outage con IC, sin doble eje | Cumple | Reglas comunes de ejes y pruebas de formato (fases 4 y 5) |
| Cero emojis | Cumple | Búsqueda en todo el repositorio. Las estrellas de nivel (★) del banco de preguntas son un símbolo tipográfico anterior al rediseño, no un emoji |
| shadcn/ui siempre que exista; componentes propios justificados | Cumple | Tabla de componentes propios en cada fase |
| Física solo en `src/vlc`; las pruebas originales sin cambios | Cumple | Los 6 ficheros originales (44 pruebas) no se han tocado desde el commit inicial; pytest en verde |
| Ningún rastro de la referencia visual | Cumple | Búsqueda: solo aparece citada en el documento de la fase 0, como referencia de trabajo |

## Resultado de `npm run revision` aquí

| Criterio | Medida | Cumple |
|---|---|---|
| Explorar abre con escena y KPI | 770 ms | Sí |
| Explorar sin scroll, con los tres paneles | 0 px de scroll | Sí |
| KPI tras mover el receptor, sin caché (< 300 ms) | mediana 124 ms, máximo 132 ms | Sí |
| Escena 3D fluida al girar (≥ 30 fps, p95 < 50 ms) | 60 fps, p95 17 ms | Sí |
| Región operativa desde Explorar (< 10 s) | 950 ms | Sí |
| Preparación del recorrido guiado | 2.0 s | Sí |
| Cada paso del recorrido, ya preparado (< 1 s) | mediana 62 ms, máximo 197 ms | Sí |
| Sin errores en la consola | ninguno | Sí |

## Pruebas

- 333 pruebas en Vitest y 86 en pytest, todas en verde. Las 44 originales siguen intactas.
- TypeScript (app, pruebas y configuración) y oxlint, sin avisos.
- `npm run prueba:humo` pasa arrancando los servidores en frío.
- `npm run revision` pasa contra la build de producción.

## Pendiente de ti: el ThinkPad

**1. Instalación.** Copia el proyecto sin `interfaz/node_modules` y sigue el README (sección Linux): entorno virtual, `pip install -r requirements.txt`, y `npm ci` en `interfaz/`.

**2. Revisión automática.** Con el entorno virtual activado, desde `interfaz/`:

```bash
npm run revision
```

Se abre Chrome solo, recorre la app unos 30 s y deja `interfaz/revision/informe.md`. Si usas Chromium en lugar de Chrome:

```bash
RUTA_NAVEGADOR=/usr/bin/chromium npm run revision
```

Pásame el informe, sobre todo si algo sale "No".

**3. Lista de comprobación manual.** Con `npm run demo` y Chrome a pantalla completa:

- [ ] La portada se ve entera y la escena gira con el ratón.
- [ ] En Explorar, arrastrar el receptor va fluido y los KPI siguen al soltar.
- [ ] Los textos grises se leen bien en la pantalla del ThinkPad (contraste).
- [ ] Región operativa: el mapa 3D gira sin tirones.
- [ ] Un Recalcular (por ejemplo E3) muestra el progreso y se puede cancelar.
- [ ] PNG y CSV se descargan desde un gráfico.
- [ ] Recorrido guiado completo con las flechas (o un mando) y Esc al final.
- [ ] Ensayo de la demo con la tabla de `docs/presentacion/guion_y_preguntas.md`, sección 3.

## Limitaciones conocidas

- **Fluidez y tiempos en el ThinkPad.** Solo los puedo medir aquí, con una gráfica mucho más potente. Las cifras que valen son las del informe del ThinkPad.
- **Servidor de desarrollo en Windows.** Al cerrar `npm run dev` de golpe, quedó un proceso hijo del recargador de uvicorn ocupando el puerto 8000. Ocurrió al pararlo desde la herramienta, sin Ctrl+C. Si `npm run demo` dice que el puerto está ocupado, cierra los procesos `python` que hayan quedado.
- **Ejecución desde la raíz.** `python -m servidor` sirve la build que haya en `interfaz/dist`. Si cambias el front, vuelve a compilar con `npm run build`.
