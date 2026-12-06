# Decisiones del rediseño

Resumen de todas las decisiones tomadas entre las fases 0 y 8, agrupadas por tema.

**Cómo leer las tablas**

- **Quién:**
  - "Prompt": venía fijada en el encargo (sección 1).
  - "Tú": la elegiste al responder una pregunta. En casi todas aceptaste la opción recomendada.
  - "Mía": la tomé yo durante la implementación y la expliqué en el documento de la fase.
- **Código** (P6, F2...): el número de la pregunta en `fase0_lectura_y_preguntas.md` o `fase1_diseno.md`.
- **Detalle:** el documento de cada fase tiene el motivo completo.

## Producto y alcance

| Decisión | Quién | Fase |
|---|---|---|
| Nombre "Simulador de Enlace VLC Industrial"; interfaz en español, punto decimal, solo tema oscuro | Prompt | — |
| Solo local, sin servicios externos; fuentes y recursos empaquetados | Prompt | — |
| Equipo objetivo: ThinkPad L480, Linux, Intel UHD 620, 1366 × 768, Chrome. Sin móvil ni tableta | Prompt | — |
| Cero emojis en todo (iconos Lucide con texto); ningún rastro de la referencia visual | Prompt | — |
| Proyecto fuera de OneDrive, en `C:\dev\VLC` (P13); git con un commit por fase (P12) | Tú | 0 |
| ThinkPad con Python 3.10+, internet y Node (P23, y fase 8) | Tú | 1, 8 |
| App Streamlit retirada al cerrar; se conserva `app/core`, que usa la API | Tú | 8 |
| README raíz reescrito para la interfaz nueva; decisiones en este documento | Tú | 8 |

## Arquitectura

| Decisión | Quién | Fase |
|---|---|---|
| React + Vite + TypeScript en el front; FastAPI sobre `src/vlc` y `app/core` en el back | Prompt | — |
| La física solo en `src/vlc`; ampliaciones del motor sin cambiar ningún resultado | Prompt | — |
| npm; `npm run dev` con concurrently para desarrollo; `python -m servidor` sirve la build en la demo (P2) | Tú | 0 |
| Campos de la API traducidos al español; los CSV conservan los nombres originales (P3) | Tú | 0 |
| Precálculo propio en `results/interfaz/` con `precalcular_interfaz.py`; `results/data/` no se toca (P7) | Tú | 0 |
| Trabajos en un proceso aparte con progreso por SSE y cancelación; callback opcional en `run` (P9) | Tú | 0 |
| openapi-typescript + openapi-fetch, TanStack Query, Zustand + zundo y React Router (P18) | Tú | 0 |
| TypeScript 5.9 en lugar de 7, porque openapi-typescript solo admite la 5 | Mía | 3 |
| Fuentes Geist auto-hospedadas con los paquetes de fontsource | Mía | 3 |
| Errores del motor traducidos en la API y asociados a su campo (`servidor/campos.py`) | Mía | 4 |
| Páginas, escena 3D, Plotly y recorrido guiado en fragmentos diferidos | Mía | 3 a 7 |
| Consultas como `queryOptions` reutilizables, para que la precarga del recorrido use las mismas claves | Mía | 7 |
| En el ThinkPad se compila allí: se copia el repo y se lanza `npm ci` y `npm run demo` | Tú | 8 |

## Sistema de diseño

| Decisión | Quién | Fase |
|---|---|---|
| shadcn/ui primero (base Radix, estilo compacto "nova"); componentes propios solo justificados | Prompt / Mía | 3 |
| Geist Sans y Geist Mono; tokens oscuros de la fase 1 | Prompt / Tú | 1 |
| Temperatura en coral `#ff8a65`, Wi-Fi en naranja; cono del LED en ámbar al 18 % (F1) | Tú | 1 |
| Mapas de calor: claro = BER alta (F4) | Tú | 1 |
| Titular de Inicio: variante 2 (F5) | Tú | 1 |
| Tooltips oscuros y opacos, sin flecha; anillo de foco al 90 % para que contraste | Mía | 3 |
| Estado siempre con icono, texto y estilo de línea, nunca solo color | Prompt | — |

## Gráficos y exportación

| Decisión | Quién | Fase |
|---|---|---|
| Recharts para curvas y barras; Plotly solo para los mapas y la superficie de E5 | Prompt | — |
| Plotly parcial (core, heatmap, contour, surface y dispersión 3D), diferido (P17) | Tú | 0 |
| BER en log con piso 10⁻¹², outage con IC, sin doble eje | Prompt | — |
| Botón PNG junto a CSV en cada gráfico: html-to-image ×2 para Recharts y la exportación propia de Plotly (P4) | Tú | 0 |
| Eje de la validación ajustado a las décadas de los datos, no de 10⁻¹² a 1 | Mía | 5 |
| Frontera BER = 10⁻³ blanca de 2.5 px sobre una línea oscura de 5 px | Mía | 5 |

## Explorar

| Decisión | Quién | Fase |
|---|---|---|
| Indicador principal: estado del enlace con el outage y su IC; margen nominal (sin bloqueo) como dato secundario (P6) | Tú | 0 |
| Arrastre con vista previa de 1000 realizaciones y punto completo al soltar (P11) | Tú | 0 |
| β con un deslizador en raíz cuadrada más campo numérico (P24) | Tú | 0 |
| E0 y E6 en el selector; cada experimento ofrece "Abrir su configuración en Explorar" (P14) | Tú | 0 |
| Un gráfico de detalle a la vez (Pérdidas, Ruido o SNR) bajo los KPI (F3) | Tú | 1 |
| Comparar A/B y Deshacer/Rehacer, con confirmación al cambiar de escenario | Prompt | — |
| A/B en las tarjetas: A en pequeño encima y B debajo | Mía | 4 |
| Flechas en la escena: 0.05 m de distancia por pulsación (0.25 m con Mayúsculas) | Mía | 4 |
| Etiquetas de la escena en una capa DOM propia en lugar de `Html` de drei | Mía | 4 |
| Línea del receptor en las curvas: sigue al último punto calculado, no a cada fotograma | Mía | 4 |

## Región operativa, Experimentos y Método

| Decisión | Quién | Fase |
|---|---|---|
| "E5 del informe" / "Mi escenario"; el punto se marca solo si el escenario coincide; distancia segura desde la curva del escenario (P8) | Tú | 0 |
| Distancia máxima segura: primer cruce de BER = 10⁻³ interpolado en log (F2) | Tú | 1 |
| E5 en lognormal y fijo, lognormal al abrir | Tú / Mía | 5 |
| Lo recalculado se conserva durante la sesión | Tú | 5 |
| Supuestos y referencias transcritos de `docs/` con una prueba que los compara | Tú | 5 |
| Wi-Fi con BER, outage y SNR, aunque sus curvas sean planas | Tú | 5 |
| Veredicto de la validación: cumple con como mucho un punto fuera del IC | Mía | 5 |
| Mapas de 340 px, para que "Tu punto" quepa sin scroll | Mía | 5 |

## Inicio y Conclusiones

| Decisión | Quién | Fase |
|---|---|---|
| Escena de la portada con composición fija y girable | Tú | 6 |
| Miniaturas de las tarjetas dibujadas con datos | Tú | 6 |
| Cifras de Conclusiones en vivo con la API | Tú | 6 |
| "Ver en Explorar" carga E0 más los cambios de la conclusión, con A fijado y B actual (sustituye a los "escenarios con nombre" de P14) | Tú | 6 |
| Conclusiones en filas a todo el ancho, con una frase corta de dato | Mía | 6 |
| Conclusión 5, estado A: lognormal con β = 0 (idéntico a fijo), para que A y B solo difieran en β | Mía | 6 |

## Modo presentación

| Decisión | Quién | Fase |
|---|---|---|
| Recorrido guiado de 7 pasos | Prompt | — |
| Pasos y frases del recorrido (F6) | Tú | 1 |
| Transición de cámara breve, unos 400 ms (P5) | Tú | 0 |
| Aumento selectivo en lugar de escalar todo ×1.25 | Tú | 7 |
| Al salir se repone el estado del usuario, incluido el historial de deshacer | Tú | 7 |
| Cifras de las frases en vivo desde lo precargado | Tú | 7 |
| Barra debajo del área principal, no superpuesta; pasos sin diálogo de confirmación | Mía | 7 |
| Teclas: flechas, AvPág y RePág para avanzar; Esc para salir | Mía | 7 |

## Pruebas

| Decisión | Quién | Fase |
|---|---|---|
| Las 44 pruebas originales siempre en verde y sin cambios | Prompt | — |
| pytest de la API y de las ampliaciones del motor; contrato de geometría Python-TypeScript; Vitest para la lógica del front (P1) | Tú | 0 |
| Prueba de humo del recorrido con Playwright sobre el navegador instalado, sin descargas (P1, fase 7) | Tú | 7 |
| Script de revisión en el equipo objetivo (`npm run revision`) y lista de comprobación manual | Tú | 8 |
| Navegador de las pruebas configurable (`NAVEGADOR_PRUEBAS`, `RUTA_NAVEGADOR`) | Mía | 7, 8 |
