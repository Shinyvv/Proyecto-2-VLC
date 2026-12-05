# Fase 5: Región operativa, Experimentos y Método

Las tres secciones que faltaban ya funcionan con datos reales: el índice y las vistas de los siete experimentos, Región operativa con sus mapas β × d y Método con la validación Monte Carlo, los supuestos y las referencias. Todas abren con el resultado precalculado y se pueden recalcular con progreso real y Cancelar. Se arranca igual que en las fases anteriores (`npm run dev` o `npm run demo` desde `interfaz/`).

## Lo que ya funciona

### Común a las tres secciones

- **Recalcular con progreso.** La barra de recálculo muestra a la izquierda los controles propios de la vista y a la derecha de dónde sale lo que se ve ("precalculado · 2000 realizaciones · semilla 42") y el botón con su tiempo estimado.
  - Durante el cálculo, el botón deja paso a la barra de progreso ("71 / 304 puntos · quedan unos 5 s") y a Cancelar. El resultado anterior sigue visible al 60 %.
  - El progreso llega por SSE. Si el flujo se corta, se pregunta a la API cada medio segundo.
  - Al salir de la vista se cancelan los trabajos en curso, para no ocupar el proceso de cálculo.
- **Resultados de la sesión.** Cada resultado recalculado se guarda por configuración: al volver a elegirla se ve sin recalcular. Al recargar la página se vuelve al precalculado.
- **Aviso cuando no coincide.** Si lo que se ve es el precalculado y la selección es otra (por ejemplo, 500 realizaciones), la barra lo dice: "Se ve el precalculado: pulsa Recalcular para usar 500 realizaciones."
- **CSV y PNG en todos los gráficos** (P4). Los mapas Plotly exportan el PNG con su propio `toImage`, que incluye la superficie WebGL.

### Experimentos

- **Índice.** Siete tarjetas (E1 a E6 y Wi-Fi 5 GHz) con la banda del color de su factor, la etiqueta, el título, una frase, un minigráfico con los datos precalculados y el estado "precalculado · N realizaciones · semilla 42".
- **Vista de cada experimento.**
  - Cabecera con su factor, aviso de alcance ("Este experimento usa su propia configuración…") y la configuración en insignias. Lo que el experimento barre sustituye a la insignia fija: E1 enseña "β 0 a 0.20 m⁻¹ · 39 puntos" en lugar de "β 0".
  - "Abrir su configuración en Explorar" (P14) carga el escenario del experimento, con el modo de polvo elegido, y pide confirmación si hay cambios sin guardar.
  - Barra con Polvo (Lognormal | Fijo | Comparar ambos) en E1 y E2, y Realizaciones (100 a 2000). La semilla es siempre 42.
- **Gráficos por experimento.**
  - E1 y E2: BER, outage con IC y SNR. Con "Comparar ambos", lognormal continuo y fijo discontinuo. Con polvo fijo, la tarjeta de comportamiento va bajo el outage.
  - E3: outage y BER con sus referencias (P_out = p_b y BER = 0.5 · p_b) y la tarjeta de bloqueo bajo la BER.
  - E4: SNR primero, los dos casos de partida y la caída de SNR calculada.
  - E5: enlaza con Región operativa, donde vive el mapa.
  - E6: veredicto "Qué factor pesa más" calculado con los casos "solo", barras de outage con IC y de BER en escala log, y la tarjeta de bloqueo bajo la BER.
  - Wi-Fi: VLC limpio, VLC con polvo y Wi-Fi, con un aviso de lo que la comparación no incluye (EMI y polvo en 5 GHz).

### Región operativa

- **Dos mapas** (P8 C): "E5 del informe" (precalculado, polvo lognormal o fijo) y "Mi escenario" (los parámetros de Explorar, calculado a demanda con progreso).
- **2D.** Mapas de calor de log₁₀ BER y de outage con la rampa F4 (claro = BER alta) y la frontera BER = 10⁻³ en blanco sobre los dos.
- **3D.** Superficie (d, β, log₁₀ BER) con la frontera dibujada sobre ella y un plano translúcido en 10⁻³. Se gira arrastrando.
- **Aviso del escenario.** Una línea dice qué se ve:
  - Si el mapa coincide con tu escenario, se marca tu punto con un círculo abierto.
  - Si difiere: "Tu escenario difiere de E5 (polvo lognormal) en FOV (60° frente a 90°) y Modelo de polvo (fijo frente a lognormal). Tu punto no se marca." Con el botón "Calcular para mi escenario".
  - Si lo único distinto es el modo de polvo, el botón es "Ver E5 con polvo fijo".
  - Si el punto cae fuera de la malla, lo explica con la extensión del mapa.
  - Con polvo Beta, explica que este mapa no existe para ese modo.
- **Clic en una celda.** Un Popover con β, d, BER y outage con IC, y "Llevar a Explorar". Solo cambia β y d, entra en el historial de Explorar y se puede deshacer. Si tu escenario difiere del mapa, lo advierte.
- **Barra "Tu punto".** β y d del escenario de Explorar, "Dentro / Fuera de la región segura" con icono y la BER del punto, y "Con β = 0.12 m⁻¹, la distancia máxima segura es 8.0 m, limitada por el FOV". Esa distancia sale siempre de la curva de tu escenario (P8 C), no del mapa.
- **Debajo, con scroll de página:** las curvas de E2 (β = 0, 0.1 y 0.2 m⁻¹) en el modo de polvo del mapa.

### Método

- **Validación Monte Carlo.**
  - Bits por punto (100 k, 1 M, 3 M), semilla editable y Recalcular.
  - Aviso: "Valida la implementación del detector OOK, no el modelo físico del canal", con la configuración que usa (E1, d = 9 m, FOV 90°, polvo fijo, siete valores de β).
  - Gráfico con la curva Q(√SNR) continua y los puntos Monte Carlo con barras de Wilson, en escala log por décadas.
  - Veredicto "7 de 7 puntos dentro del IC 95 %", con icono de cumple si hay como mucho un punto fuera, y de atención si hay más, con la explicación. Avisa si algún punto tiene menos de 100 errores.
  - Tabla detallada plegable con lo mismo que la tabla de la app actual.
- **Supuestos.** Los seis supuestos con sus etiquetas [B], [S] y [D] (el tooltip dice qué significan) y un filtro por etiqueta, y las seis limitaciones en un bloque aparte.
- **Referencias.** Tabla R1 a R16 con obra, enlace y uso en el modelo.

## Cambios en la API

| Cambio | Para qué |
|---|---|
| `GET /api/validacion/curva-analitica?snr_db_min&snr_db_max&puntos` | La curva Q(√SNR) continua de Método. Rango de −20 a 60 dB; 422 si el máximo no supera al mínimo |
| `POST /api/region/diferencias?modo_polvo=` | Compara tu escenario con el mapa E5 en el modo elegido. Antes comparaba siempre con lognormal |
| Región con polvo Beta | El trabajo de región responde 422: con Beta, el β medio lo fija β máximo y el eje β del mapa no cambiaría nada |
| `ExperimentoInfo.snr_umbral_db` | γth del experimento, para la línea de la SNR |
| Casos de E6 con claves estables | `referencia`, `solo_polvo`, `solo_bloqueo`, `solo_temperatura`, `combinado`. El CSV conserva los nombres del informe |

`openapi.json` y `esquema.d.ts` regenerados; `test_openapi_al_dia.py` lo comprueba.

## Estructura nueva

```
interfaz/src/
  trabajos/
    progreso.ts              cuentas del progreso y textos de tiempo (puras)
    useRecalculo.ts          lanzar, seguir por SSE, cancelar y recoger resultados
  componentes/
    trabajos/BarraRecalculo.tsx   barra de recálculo y ProgresoTrabajo
    estado/AlertaAlcance.tsx      aviso neutro de alcance
    graficos/plotly/              Plotly parcial, envoltorio, tema, PNG y ajuste de `global`
  experimentos/
    resultados.ts            precalculados, recalculados de la sesión y qué se muestra
    catalogo.ts              nombres, casos de E4, E6 y Wi-Fi, insignias de configuración
    graficos/                series, tabla por métrica y paneles BER, outage y SNR
    vistas/                  E1 a E4 y Wi-Fi (VistasBarrido), E6
    VistaExperimento.tsx, MiniGrafico.tsx
  region/
    datos.ts                 malla, celda cercana, interpolación, textos, Mi escenario
    estado.ts, consultas.ts
    MapaRegion.tsx           mapas 2D y superficie 3D (carga diferida)
    AvisoRegion.tsx, BarraPunto.tsx, CurvasE2.tsx
  metodo/
    contenido.ts             supuestos, limitaciones y referencias transcritos
    validacion.ts            puntos, veredicto y eje log (puras)
    PestanaValidacion.tsx, PestanasTexto.tsx, TextoMarcado.tsx, estado.ts
  explorar/
    cargaEscenario.ts        cargar un escenario con confirmación, desde Explorar o un experimento
    DialogoCargaEscenario.tsx
```

Componentes de shadcn añadidos: Popover, Progress y Table.

## Componentes propios y por qué

| Componente | Por qué no basta shadcn |
|---|---|
| `GraficoPlotly` | shadcn no tiene Plotly, y `react-plotly.js` arrastraría el paquete completo en lugar del parcial (P17). Dibuja con `Plotly.react` y libera el gráfico al desmontar |
| `MapaRegion` y `PanelMapa` | Los mapas de calor, el contorno y la superficie no existen en Recharts. Se montan sobre `GraficoPlotly`, `MarcoGrafico` y `Popover` |
| `ProgresoTrabajo` y `BarraRecalculo` | `Progress` solo da la barra; aquí hacen falta puntos, tiempo restante con el ritmo real y Cancelar (ya previsto en la fase 1) |
| `PanelesMetricas` | Las tres métricas de un barrido con eje log y piso, IC del outage, SNR oculta donde la BER satura y referencias rotuladas, iguales en E1 a E4 y Wi-Fi. Se monta sobre `Chart` |
| `MiniGrafico` | Gráfico decorativo sin ejes para las tarjetas del índice. Se monta sobre `Chart`; el de E5 es una rejilla CSS |
| `TooltipPunto` (validación) | El tooltip de Recharts toma el índice de la primera serie cuando cada serie trae sus datos, y la curva y los puntos no comparten abscisas: mostraba el valor equivocado |
| `TextoMarcado` e `InsigniaEtiqueta` | El texto de los supuestos lleva fórmulas en mono, negritas y etiquetas [B], [S], [D] dentro de la frase. Se monta sobre `Badge` y `Tooltip` |
| `AlertaAlcance` | Solo fija el estilo neutro del aviso de alcance sobre `Alert`, para que sea igual en todas las vistas |

## Decisiones técnicas de esta fase

Ninguna cambia algo aprobado, pero conviene que las revises.

| Tema | Decisión | Motivo |
|---|---|---|
| Modo inicial del mapa E5 | Lognormal, el del informe | Es "E5 del informe". Si tu escenario solo difiere en el modo, el aviso ofrece "Ver E5 con polvo fijo" |
| Frontera BER = 10⁻³ | Blanca de 2.5 px sobre una línea oscura de 5 px | La frontera cae en la zona clara de la rampa y, sin la sombra, se perdía |
| Vista 3D | Solo la BER; el outage queda en 2D | Lo pide el boceto de la fase 1 (4.3). La frontera se dibuja también sobre la superficie |
| Clave de "Mi escenario" | No cuenta β, d ni realizaciones | β y d son los ejes; las realizaciones las elige la barra. Así, al mover el receptor en Explorar el mapa sigue valiendo. Con otras realizaciones se ve el último del mismo escenario con aviso |
| Semilla de "Mi escenario" | La de tu escenario | El cálculo usa la configuración de Explorar; la barra la muestra |
| "Llevar a Explorar" | β y d redondeados al paso de sus controles, como un cambio más del historial | Se puede deshacer con Ctrl+Z |
| Alto de los mapas | 340 px | La barra "Tu punto" queda visible sin scroll a 1366 × 768; solo las curvas de E2 piden scroll, como en el boceto |
| Curvas de E2 bajo los mapas | El recálculo de E2 si existe para sus realizaciones elegidas; si no, el precalculado | Recalcular E2 es cosa de su vista; aquí se enlaza con "Abrir E2" |
| Eje de la validación | Décadas que ocupan los datos (aquí 10⁻⁴ a 10⁻¹), no 10⁻¹² a 1 | Con todo el rango, los siete puntos quedaban en una franja estrecha |
| Veredicto de la validación | Cumple con como mucho un punto fuera del IC | Con siete puntos e IC del 95 %, que dos o más queden fuera por azar ocurre un 4.4 % de las veces; la tarjeta lo explica |
| Filtro de supuestos | Sin selección se ven todos; cuenta también las etiquetas dentro del texto | "Polvo [B]+[S]" incluye "Se omite la componente dispersada [D]": con el filtro D debe aparecer |
| Enlaces de las referencias | Se abren en una pestaña nueva al hacer clic | Es navegación del usuario; la app no consulta ningún servicio externo |
| Plotly en Vite | Módulo `entorno.ts` que define `global` antes de cargar Plotly | `has-hover`, dependencia de Plotly, lee `global` (solo existe en Node) y la página fallaba |
| Aviso de tamaño de Vite | Límite en 1800 kB | Plotly parcial ocupa 1.7 MB (564 kB comprimido) en un fragmento que solo se carga en Región operativa. Casi todo es la parte 3D (superficie y dispersión 3D) |
| Alto de los gráficos de E6 | 158 px | Con el veredicto en dos líneas y la tarjeta de bloqueo bajo la BER, a 214 px la vista se pasaba 53 px |
| Wi-Fi | La serie Wi-Fi sale de las filas de VLC limpio | Las columnas Wi-Fi son idénticas en los dos casos: el polvo no afecta a 5 GHz |

## Pruebas

| Dónde | Pruebas | Qué cubren |
|---|---|---|
| `interfaz/src/region/region.test.ts` | 12 | Malla β × d (orden, piso y techo), celda cercana, punto dentro del mapa, interpolación, textos, clave y elección de "Mi escenario", diferencias redactadas |
| `interfaz/src/experimentos/experimentos.test.ts` | 11 | Tabla por métrica (orden, piso de la BER, SNR oculta, IC como desviaciones, referencias, lector Wi-Fi), insignias de configuración, qué resultado se muestra y su clave |
| `interfaz/src/trabajos/trabajos.test.ts` | 7 | Progreso de varios trabajos, tiempo restante, fase final, textos de tiempo y estimación |
| `interfaz/src/metodo/contenido.test.ts` | 7 | Supuestos, limitaciones y referencias iguales a `docs/assumptions.md` y `docs/references.md`: títulos, etiquetas, textos (devolviendo β, ·, −, ≤, 10⁻³ a la notación de los documentos), enlaces y usos |
| `interfaz/src/metodo/validacion.test.ts` | 6 | Puntos dentro del IC y con errores suficientes, veredicto, probabilidad de puntos fuera, eje por décadas y rango de SNR |
| `tests/test_api.py` y `tests/test_ampliaciones.py` | +3 | Diferencias por modo de polvo, curva analítica, región con Beta rechazada |

En total: 306 en Vitest y 86 en pytest. Las 44 originales siguen sin cambios y `src/vlc` no se toca en esta fase. Sin emojis en el código ni en los documentos nuevos.

## Verificado en el navegador (1366 × 650)

- **Sin scroll de página** en el índice, en las siete vistas de experimento y en Método (validación y supuestos): `main` mide 606 px, igual que su contenido. En Región operativa la barra "Tu punto" acaba a 621 de 650 px; las curvas de E2 quedan debajo, con scroll.
- **Región operativa.** Mapas 2D y 3D, Popover de una celda, "Llevar a Explorar" (Explorar recibe β = 0.180 y d = 7.75 m y se marca "Modificado"), "Calcular para mi escenario" con progreso (304 puntos en 4.7 s) y el punto marcado al volver a Región por la navegación.
- **Método.** Recalcular con semilla 7 (0.2 s, 6 de 7 dentro, "Uno fuera, dentro de lo esperable por azar"), tooltip de los puntos, tabla detallada, filtro D (3 de 6) y referencias.
- **Explorar sigue igual.** Selector con "Escenarios de partida" y, tras abrir E1 desde su vista, el grupo "Abierto desde un experimento".
- **Build de producción** servida por `python -m servidor`: Región dibuja sus dos mapas sin errores en la consola.

## Limitaciones conocidas

- **Recarga de la página.** Los resultados recalculados, el escenario de Explorar y las selecciones viven en memoria: al recargar se vuelve a E0 y a los precalculados (decidido así en esta fase).
- **Tiempos estimados.** Salen de lo que tardó el precálculo en este PC y escalan con las realizaciones. En el ThinkPad serán mayores; el tiempo restante del progreso sí usa el ritmo real.
- **Notación de los supuestos.** La prueba devuelve la notación tipográfica a la de los documentos con una tabla de equivalencias. Si los documentos cambian de notación, la tabla de la prueba también tiene que cambiar.

## Pendiente de ti: prueba en el ThinkPad (con la de la fase 4)

Con la build de producción, abre http://127.0.0.1:8000/region y prueba:

1. Pasar de 2D a 3D y girar la superficie.
2. "Calcular para mi escenario" con 200 realizaciones.

Me interesa saber si la superficie gira con fluidez y cuánto tarda el cálculo (lo dice la barra al terminar).
