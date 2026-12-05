# Fase 1. Diseño

Proyecto: nueva interfaz 3D del Simulador de Enlace VLC Industrial.
Estado: pendiente de aprobación. No se ha escrito código de la interfaz.
Base: decisiones de la fase 0 (todas las recomendaciones aceptadas). Todas las cifras de este documento se calcularon con el motor actual (`src/vlc`, semilla 42).

---

## 0. Hecho en esta fase

- Repositorio git iniciado en la rama `main`, con `.gitignore` (caches de Python, `node_modules`, `dist`) y un primer commit con el estado actual (P12).
- Quitados los emojis de `docs/proyecto_en_profundidad.md`; donde describían la app actual, ahora se nombran con palabras (P20).
- Revisada la referencia visual a 1366 × 650 (portada y banco óptico), solo para extraer patrones (sección 1).
- Nota: con git iniciado, `run()` escribe el hash del commit en la columna `git_hash` en lugar de `no-git`. No afecta a ninguna métrica, pero las pruebas de "sin cambios en los resultados" (fase 2) compararán todas las columnas salvo esa.

Pendiente de la fase 0: **P23** (Python, Node e internet en el ThinkPad). No bloquea esta fase; la necesito antes de la fase 3.

---

## 1. Patrones extraídos de la referencia (medidos, no copiados)

| Patrón | Valor medido | Cómo lo adopto |
|---|---|---|
| Fondo | casi negro, `rgb(4,4,6)` | `--background` #060608 |
| Texto principal / secundario | `rgb(244,244,246)` / `rgb(163,163,173)` | `--foreground` #f4f4f5, `--muted-foreground` #a1a1aa |
| Separadores de panel | blanco al 7.5 % | `--border` blanco al 8 % |
| Tarjetas | blanco al 3.5 %, radio 20 px, borde del color de estado al 40 % | `--card` blanco al 4 %; radio 12 px (más sobrio, estilo shadcn); borde de estado al 40 % |
| Hojas flotantes | `rgb(12,12,17)`, borde blanco al 16 %, radio 28 px | `--popover` #111115, borde al 14 %, radio 12 px |
| Banco 3D | panel izquierdo 236 px, derecho 330 px, barra con vistas, capas, deshacer/rehacer/restablecer y KPI arriba a la derecha | Igual en estructura, con 260 / 340 px (sección 4.2) |
| Resultados | debajo del lienzo, con scroll de página | **No se adopta**: aquí los resultados van en el panel derecho, sin scroll de página (criterio de aceptación) |

---

## 2. Tokens del tema oscuro

Se escriben como variables del tema oscuro de shadcn/ui (Tailwind v4, `@theme inline`), sin sistema paralelo. El mismo objeto se exporta a TypeScript (`src/tema/tokens.ts`) para la escena 3D y Plotly.

### 2.1 Base (variables shadcn)

| Variable | Valor | Uso |
|---|---|---|
| `--background` | `#060608` | Fondo de la app |
| `--foreground` | `#f4f4f5` | Texto principal (contraste 18.4:1) |
| `--card` | `rgb(255 255 255 / 0.04)` (equivale a #101012) | Tarjetas y paneles de vidrio |
| `--card-foreground` | `#f4f4f5` | |
| `--popover` | `#111115` | Menús, tooltips, diálogos (opaco para legibilidad) |
| `--popover-foreground` | `#f4f4f5` | |
| `--primary` | `#f4f4f5` | Botón primario (claro sobre oscuro, estilo shadcn) |
| `--primary-foreground` | `#0a0a0c` | |
| `--secondary` | `rgb(255 255 255 / 0.07)` | Botón secundario |
| `--secondary-foreground` | `#f4f4f5` | |
| `--muted` | `rgb(255 255 255 / 0.05)` | Fondos apagados (pista del slider, skeleton) |
| `--muted-foreground` | `#a1a1aa` | Texto secundario (7.9:1 sobre fondo, 7.4:1 sobre tarjeta) |
| `--accent` | `rgb(255 255 255 / 0.09)` | Hover de elementos |
| `--accent-foreground` | `#f4f4f5` | |
| `--destructive` | `#f87171` | Acciones destructivas (descartar cambios) |
| `--border` | `rgb(255 255 255 / 0.08)` | Bordes finos |
| `--input` | `rgb(255 255 255 / 0.12)` | Bordes de campos |
| `--ring` | `rgb(255 255 255 / 0.45)` | Foco visible |
| `--radius` | `0.75rem` (12 px) | Base de radios (sm 8, md 10, lg 12, xl 16) |

Extras del proyecto (mismo mecanismo de variables):

| Variable | Valor | Uso |
|---|---|---|
| `--texto-tenue` | `#8b8b94` | Etiquetas mono en mayúsculas (6.0:1) |
| `--borde-fuerte` | `rgb(255 255 255 / 0.14)` | Paneles flotantes, etiquetas 3D |
| `--sombra-flotante` | `0 24px 64px -16px rgb(0 0 0 / 0.7)` | Sombras largas y difusas de popovers y etiquetas 3D |
| `--lienzo` | `#08080b` | Fondo de la escena 3D (ligeramente distinto del fondo para separar el lienzo) |

### 2.2 Estado (siempre con icono Lucide y texto)

| Estado | Color | Icono | Texto | Fondo de tarjeta | Borde | Contraste sobre tarjeta |
|---|---|---|---|---|---|---|
| Cumple | `#3ccf7a` | `CircleCheck` | Cumple | color al 8 % | color al 40 % | 9.4:1 |
| Atención | `#f5b93d` | `TriangleAlert` | Atención | color al 8 % | color al 40 % | 10.8:1 |
| No cumple | `#f87171` | `OctagonX` | No cumple | color al 8 % | color al 40 % | 6.9:1 |
| Sin estado | `#a1a1aa` | (ninguno) | — | `--card` | `--border` | 7.4:1 |

### 2.3 Series de gráficos (`--chart-1` … `--chart-8`)

Mismo orden y semántica que la app actual, con la luminancia subida para fondo oscuro. Todos superan 5.6:1 sobre tarjeta.

| Variable | Valor | Antes (claro) | Semántica |
|---|---|---|---|
| `--chart-1` | `#4b93f0` | `#2a78d6` | VLC, serie principal |
| `--chart-2` | `#f07a45` | `#eb6834` | Wi-Fi, serie 2 |
| `--chart-3` | `#2ec48d` | `#1baf7a` | Serie 3 |
| `--chart-4` | `#f0b020` | `#eda100` | LED |
| `--chart-5` | `#ec8ab0` | `#e87ba4` | Serie 5 |
| `--chart-6` | `#3aa83a` | `#008300` | Serie 6 |
| `--chart-7` | `#8b7cf0` | `#6250d6` | Serie 7 |
| `--chart-8` | `#ef6464` | `#e34948` | Serie 8 |

Neutros de gráfico: rejilla `rgb(255 255 255 / 0.06)`, ejes `rgb(255 255 255 / 0.14)`, marcas `#8b8b94`, umbrales y rótulos `#a1a1aa` discontinuos.

### 2.4 Colores de factor

| Factor | Color | Etiqueta mono | Dónde aparece |
|---|---|---|---|
| Geometría / distancia | `#4b93f0` | `GEOMETRIA` | Grupo Posición y Hardware, E2, rayo y FOV en la escena |
| Polvo | `#c9a67a` | `POLVO` | Grupo Entorno (polvo), E1, E5, partículas |
| Bloqueo | `#ec8ab0` | `BLOQUEO` | Grupo Entorno (bloqueo), E3, obstáculo |
| Temperatura | `#f07a45` | `TEMPERATURA` | Grupo Entorno (temperatura), E4, LED |
| Combinado | `#b4b4bd` | `COMBINADO` | E6 |

Conflicto que debes resolver (pregunta F1): el naranja de temperatura es el mismo que el de Wi-Fi (`--chart-2`), y el ámbar del cono del LED (`--chart-4`) es cercano al ámbar de "Atención".

### 2.5 Escala secuencial (mapas de calor Plotly)

Perceptual y legible sobre negro, de oscuro (BER baja, enlace bueno) a claro (BER alta): `#0d1b2a`, `#14365c`, `#1d558f`, `#2f78c4`, `#5b9ee6`, `#9cc6f2`, `#e3f0fd`. El contorno BER = 10⁻³ va en `#f4f4f5`, 3 px, con rótulo.

Nota: hoy la rampa va al revés (claro = BER baja). Sobre fondo negro, que el "peligro" sea lo más luminoso lo hace saltar a la vista; si prefieres conservar la lectura de la app actual, se invierte sin otro cambio.

### 2.6 Tipografía (Geist auto-hospedada desde el paquete `geist`)

| Rol | Fuente | Tamaño / interlínea | Peso | Notas |
|---|---|---|---|---|
| Etiqueta de bloque | Geist Mono | 11 px / 16, mayúsculas, espaciado 0.12 em | 500 | `ENTORNO`, `EXPERIMENTO · E3` |
| Cuerpo | Geist Sans | 14 px / 20 | 400 | |
| Cuerpo pequeño, ayudas | Geist Sans | 12 px / 16 | 400 | Validación en línea, notas al pie |
| Título de panel | Geist Sans | 14 px / 20 | 600 | |
| Título de sección | Geist Sans | 20 px / 28 | 600 | |
| Titular de Inicio | Geist Sans | 44 px / 48, espaciado −0.02 em | 600 | Sin degradados |
| Valor de KPI | Geist Mono, `tabular-nums` | 28 px / 32 | 500 | Indicador principal 32 px |
| Cifras en tablas y controles | Geist Mono, `tabular-nums` | 13 px | 400 | |
| Modo presentación | todo × 1.25 | | | Trazos de gráfico 2 → 3 px |

Formato numérico: punto decimal; superíndices reales (10⁻³, m⁻¹); espacio entre número y unidad (4.89 µW, −23.1 dBm); signo menos tipográfico (−); BER por debajo de 10⁻¹² como "< 10⁻¹²".

---

## 3. Titular de Inicio: tres variantes

1. **Titular:** Luz que transmite datos, incluso entre polvo y máquinas.
   **Subtítulo:** Simula un enlace VLC dentro de una nave industrial y mide cuánto aguanta frente al polvo, los bloqueos y el calor.
2. **Titular:** ¿Cuánto aguanta un enlace de luz en una nave industrial?
   **Subtítulo:** Mueve el receptor, añade polvo, bloqueos y calor, y mira en directo la tasa de error y la probabilidad de interrupción.
3. **Titular:** Simulador de Enlace VLC Industrial.
   **Subtítulo:** Un LED en el techo, un fotodetector a un metro del suelo y cuatro factores que deciden si el enlace se sostiene.

Recomiendo la 2: plantea la pregunta central del proyecto y dice en una línea qué se puede hacer.

---

## 4. Wireframes

Viewport de trabajo: 1366 × 650 px (Chrome a 1366 × 768 sin las barras del navegador). Las medidas son en px.

### 4.0 Navegación común (alto 44)

```
+------------------------------------------------------------------------------------------------+
| [logo] Simulador de Enlace VLC Industrial   Inicio  Explorar  Región operativa  Experimentos   |
|                                             Método  Conclusiones                  [Presentar]  |
+------------------------------------------------------------------------------------------------+
```
En una sola línea a 1366 px. El enlace activo lleva fondo `--accent`. "Presentar" es `Button` primario con icono `Presentation`.

### 4.1 Inicio (con scroll de página; es la única pantalla que lo permite)

```
+-- nav ------------------------------------------------------------------------------------------+
|                                                                                                 |
|  SIMULADOR · LUZ VISIBLE · OOK-NRZ 1 Mb/s                 +----------------------------------+  |
|                                                           |                                  |  |
|  ¿Cuánto aguanta un enlace de luz                         |   Escena 3D de la nave           |  |
|  en una nave industrial?                                  |   (estática, girable con ratón)  |  |
|                                                           |   LED, cono, receptor, rayo      |  |
|  Mueve el receptor, añade polvo, bloqueos y calor,        |                                  |  |
|  y mira en directo la tasa de error y la probabilidad     |   "Arrastra para girar"          |  |
|  de interrupción.                                         +----------------------------------+  |
|                                                                                                 |
|  [Explorar el enlace ->]  [Ver la región operativa]                                             |
|                                                                                                 |
|  EMPEZAR POR                                                                                    |
|  +---------------------+ +---------------------+ +---------------------+ +--------------------+ |
|  | [render escena]     | | [mini mapa de calor]| | [chips E1..E6, WiFi]| | [curva validación] | |
|  | EXPLORAR            | | REGION OPERATIVA    | | EXPERIMENTOS        | | METODO             | |
|  | Mueve el receptor y | | Dónde funciona el   | | Siete experimentos  | | Validación Monte   | |
|  | mira el enlace      | | enlace según polvo  | | precalculados       | | Carlo, supuestos   | |
|  | Abrir ->            | | y distancia. Abrir->| | Abrir ->            | | Abrir ->           | |
|  +---------------------+ +---------------------+ +---------------------+ +--------------------+ |
|                                                                                                 |
|  LOS CUATRO FACTORES                                                                            |
|  | GEOMETRIA (azul)    | POLVO (arena)        | BLOQUEO (rosa)       | TEMPERATURA (naranja)   | |
|  | cos^m(phi)/d^2      | exp(-beta·d)         | Bernoulli(p_b)       | Tj = Ta + 60 °C         | |
|  | Corte si psi > FOV  | Atenúa con la        | Un obstáculo corta   | Menos potencia, más     | |
|  |                     | distancia recorrida  | la línea de visión   | ruido; efecto pequeño   | |
|  | Ver E2 ->           | Ver E1 ->            | Ver E3 ->            | Ver E4 ->               | |
+-------------------------------------------------------------------------------------------------+
```
Las ecuaciones se muestran en Geist Mono con los símbolos reales (cosᵐφ / d², exp(−β·d), etc.). Las miniaturas son imágenes estáticas generadas una vez (sin cargar Plotly ni una segunda escena 3D en Inicio, salvo la del hero).

### 4.2 Explorar (sin scroll de página)

Presupuesto vertical: nav 44 + barra de Explorar 44 + cuerpo 562 = 650.
Presupuesto horizontal: panel izquierdo 260 + lienzo 766 (flexible) + panel derecho 340 = 1366. Los laterales se colapsan a 40 px (solo iconos), con lo que el lienzo llega a 1286.

```
+-- nav (44) -------------------------------------------------------------------------------------------+
| Escenario [E0 Referencia v] (Modificado)  [Deshacer][Rehacer][Restablecer] | [3D|Lateral|Superior] |   |
| [Capas v] [Fijar como A]                                         ESTADO  [CircleCheck] Cumple        |
|                                                                  Outage 0.000 · BER < 10⁻¹²          |
+-----------------+-----------------------------------------------------+-------------------------------+
| (260)           | (766 x 562)                                         | (340)                          |
| [resumen: 0     |                                                     | [Enlace] [Curvas vs distancia] |
|  errores,       |   +-------------+                                   |                                |
|  1 aviso]       |   | LED         |   techo, aristas finas            | +------------+ +------------+  |
|                 |   | Pt 0.82 W   |                                   | | OUTAGE     | | BER        |  |
| ENTORNO (abierto)|  | Tj 85 °C    |      cono ámbar translúcido       | | 0.000      | | < 10⁻¹²    |  |
|  POLVO          |   +-------------+                                   | | IC [0,0.004]| | obj. 10⁻³ |  |
|  [Fijo|Logn|Beta]|        \  rayo LOS verde                          | | Cumple     | | Cumple     |  |
|  beta [===o---] |         \                                           | +------------+ +------------+  |
|        [0.000]  |          \           partículas estáticas         | +------------+ +------------+  |
|  [ ] rango ext. |           \                                         | | SNR MEDIA  | | MARGEN NOM.|  |
|  BLOQUEO        |      +-------------+                                | | 43.2 dB    | | 33.4 dB    |  |
|  p_b [o------]  |      | RECEPTOR    |  carril x con marcas 0..10 m   | | γth 9.80 dB| | sin bloqueo|  |
|  TEMPERATURA    |      | d 4.00 m    |                                | +------------+ +------------+  |
|  Ta [==o----]   |      | psi 0.0°    |                                | +---------------------------+  |
|  Tj = 85 °C     |      | Cumple      |                                | | P_r  4.89 µW · −23.1 dBm  |  |
|                 |      +-------------+                                | +---------------------------+  |
| POSICION (cerr.)|  ======[R]==================================       |                                |
| HARDWARE (cerr.)|  suelo con rejilla de 1 m                           | DETALLE [Pérdidas|Ruido|SNR]   |
| SIMULACION (c.) |                                                     | +---------------------------+  |
|                 | Arrastra el receptor · arrastra el fondo para girar | | cascada de pérdidas en dB |  |
|                 | · rueda para zoom · flechas para mover el receptor  | | (barras horizontales)     |  |
| [Exportar YAML] | 1000 realizaciones en 96 ms · LOS de primer orden,  | |                           |  |
|                 | sin multitrayecto · semilla 42 · en caché           | +---------------------------+  |
+-----------------+-----------------------------------------------------+-------------------------------+
```

Detalles:

- **Barra de Explorar (44):** de izquierda a derecha: `Select` de escenario, `Badge` "Modificado" (con `Tooltip` que lista los cambios), Deshacer / Rehacer / Restablecer (iconos `Undo2`, `Redo2`, `RotateCcw`), `ToggleGroup` de cámara, `DropdownMenu` "Capas" con casillas, "Fijar como A" (`Pin`) y, a la derecha, el **indicador principal** (decisión P6): estado del enlace con icono y texto, y debajo "Outage 0.000 · BER < 10⁻¹²" en mono.
- **Panel izquierdo:** `Accordion` con los cuatro grupos; Entorno abierto por defecto y los demás plegados, para no necesitar scroll; si se abren varios, el panel tiene `ScrollArea` propio. Arriba, una línea de resumen de validación ("Sin avisos" o "1 aviso · 1 nota"). Cada aviso aparece bajo su control en 12 px con icono y color de estado. Al pie, "Exportar configuración (YAML)".
  - Posición: un `Slider` de d (4–10.77 m) con lectura "x = 0.00 m · ψ = 0.0°".
  - Hardware: FOV, P_t, I_bg con lectura "I_bg efectiva 1.00 mA".
  - Simulación: realizaciones (`Select`) y semilla (`Input`).
- **Lienzo:** fondo `--lienzo`; barra de ayuda arriba a la izquierda; nota del modelo al pie. Las etiquetas flotantes son `Card` pequeñas (`--popover`, borde fuerte, sombra flotante).
- **Panel derecho, pestaña Enlace:** 5 KPI en rejilla de 2 columnas (P_r ocupa la fila completa), unos 230 px; debajo, un `ToggleGroup` "Pérdidas | Ruido | SNR" que muestra **un solo gráfico de detalle a la vez** (unos 220 px). Así todo cabe sin scroll (ver F3).
  - La tarjeta de comportamiento no intuitivo aparece justo debajo de la tarjeta afectada, a ancho completo. Cuando aparece, el panel derecho puede necesitar scroll interno; los KPI siguen visibles arriba.
- **Panel derecho, pestaña Curvas vs distancia:** tres gráficos apilados (BER, outage, SNR), de unos 150 px cada uno, con eje x compartido; un botón "Ampliar" abre las tres curvas a lo ancho sobre el lienzo (`Dialog` no modal o panel redimensionable).
- **Error de validación:** la escena y los resultados se quedan en el último estado válido, atenuados al 50 %, con una franja arriba del lienzo: "Mostrando el último estado válido. Corrige: FOV debe estar en (0, 90]".
- **Comparar A/B:** el `Pin` cambia a "Quitar A" (`PinOff`); los KPI pasan a dos columnas A | B con flechas `ArrowUp` / `ArrowDown` coloreadas por el estado de la diferencia; en las curvas A se dibuja tenue; en la escena aparece un receptor fantasma al 35 % de opacidad.

### 4.3 Región operativa (sin scroll de página)

```
+-- nav ------------------------------------------------------------------------------------------------+
| REGION OPERATIVA   [E5 del informe | Mi escenario]   [2D | 3D]   precalculado · 200 realiz. · semilla 42 |
|                                                                              [Recalcular] [CSV] [PNG]  |
+-------------------------------------------------------------------------------------------------------+
| [Alert neutro] Tu escenario coincide con E5: se marca tu punto.                                       |
|   (o bien) Tu escenario difiere de E5 en FOV (60° frente a 90°) y p_b (0.20 frente a 0).               |
|            El punto no se marca. [Calcular para mi escenario]                                          |
+---------------------------------------------------+---------------------------------------------------+
| log10(BER promedio)                               | Probabilidad de interrupción                      |
|  beta                                             |  beta                                              |
|  0.30 +--------------------------------------+    |  0.30 +--------------------------------------+    |
|       |           claro = BER alta            |    |       |                                      |    |
|       |      contorno BER = 10⁻³ ---.        |    |       |                                      |    |
|       |                    (o) tu punto       |    |       |                                      |    |
|  0.00 +--------------------------------------+    |  0.00 +--------------------------------------+    |
|        4.5                  d (m)            9.0  |        4.5                                  9.0   |
+---------------------------------------------------+---------------------------------------------------+
| TU PUNTO   β = 0.20 m⁻¹ · d = 7.00 m   [OctagonX] Fuera de la región segura                            |
|            Con β = 0.20 m⁻¹, la distancia máxima segura es 5.8 m.      [Llevar a Explorar]              |
+-------------------------------------------------------------------------------------------------------+
| (debajo, con scroll de página) E2 · BER vs distancia para β = 0, 0.1 y 0.2                             |
+-------------------------------------------------------------------------------------------------------+
```
Al pasar sobre una celda: β, d, BER y outage exactos; al hacer clic, una `Popover` con "Llevar a Explorar (β, d)". En modo 3D, una superficie (d, β, log₁₀ BER) con un plano translúcido en 10⁻³.

### 4.4 Experimento (ejemplo: E3 Bloqueo)

```
+-- nav ------------------------------------------------------------------------------------------------+
| Experimentos / E3                                                                                      |
| BLOQUEO · E3                                                                                           |
| Outage frente a probabilidad de bloqueo                                                                |
| [Alert] Este experimento usa su propia configuración (E3). Los ajustes de Explorar no se aplican aquí. |
| [d 4 m] [β 0] [FOV 60°] [25 °C] [p_b 0 a 0.30, 13 puntos]          [Abrir su configuración en Explorar]|
+-------------------------------------------------------------------------------------------------------+
| Realizaciones [2000 v]          precalculado · 2000 realiz. · semilla 42   [Recalcular] [CSV] [PNG]  |
|   (durante el recálculo) [=========>          ] 7 / 13 puntos · quedan unos 3 s   [Cancelar]          |
+---------------------------------------------------+---------------------------------------------------+
| Probabilidad de interrupción (métrica informativa)| BER promedio                                      |
|  con barras IC 95 % y referencia P_out = p_b      |  con referencia 0.5·p_b                           |
|                                                   | [Lightbulb] Con bloqueo, la BER no informa         |
|                                                   |  Vale 0.5·p_b por construcción: mira el outage.   |
+---------------------------------------------------+---------------------------------------------------+
```
Durante el recálculo, el resultado anterior sigue visible y atenuado. Los experimentos con modo de polvo (E1, E2, E5) añaden en la barra `ToggleGroup` "Lognormal | Fijo | Comparar ambos".

Índice de Experimentos: rejilla de 7 tarjetas (E1–E6 y Wi-Fi 5 GHz), cada una con banda del color del factor, etiqueta mono, título, una frase, mini gráfico y estado "precalculado · 2000 realizaciones · semilla 42".

### 4.5 Método

```
+-- nav ------------------------------------------------------------------------------------------------+
| METODO        [Validación Monte Carlo] [Supuestos] [Referencias]   (Tabs)                              |
+-------------------------------------------------------------------------------------------------------+
| Bits por punto [100 k | 1 M | 3 M]  ~1 s / ~4 s / ~12 s (estimado)  Semilla [42]   [Recalcular] [CSV]  |
| [Alert neutro] Valida la implementación del detector OOK, no el modelo físico del canal.              |
+-----------------------------------------------------------+-------------------------------------------+
| BER frente a SNR eléctrica (dB)                           |  [CircleCheck]                            |
|  curva Q(√SNR) continua                                   |  7 de 7 puntos dentro del IC 95 %          |
|  rombos Monte Carlo con barras de Wilson                  |  (se espera alrededor del 95 %)           |
|                                                           |  Mínimo de errores por punto: N            |
+-----------------------------------------------------------+-------------------------------------------+
| [Tabla detallada v]  (Collapsible con Table: β, SNR, BER analítica, BER MC, IC, errores, dentro)       |
+-------------------------------------------------------------------------------------------------------+
```
Las estimaciones de tiempo se medirán en la fase 2; las de este esquema son orientativas.
Supuestos: lista con filtro `ToggleGroup` [B] [S] [D] y las 6 limitaciones en un bloque aparte. Referencias: `Table` R1–R16 con autor, título, enlace y uso en el modelo.

### 4.6 Conclusiones

```
+-- nav ------------------------------------------------------------------------------------------------+
| CONCLUSIONES                                                                                           |
| Cinco recomendaciones para desplegar VLC en planta                                                     |
+-------------------------------------------------------------------------------------------------------+
| +-----------------------------------------------+ +-----------------------------------------------+   |
| | POLVO · 1                                     | | BLOQUEO · 2                                   |   |
| | Limitar el alcance por luminaria              | | Diversidad espacial contra el bloqueo         |   |
| | Con β = 0.2 m⁻¹ y FOV 90°, la BER cruza 10⁻³  | | Quintuplicar P_t sube el margen nominal de    |   |
| | hacia 5.8 m; a 6.5 m el outage es 0.29.       | | 33.4 a 47.3 dB, pero el outage sigue en 0.18. |   |
| | [Ver en Explorar]                             | | [Ver en Explorar]                             |   |
| +-----------------------------------------------+ +-----------------------------------------------+   |
| | GEOMETRIA · 3 | ... | TEMPERATURA · 4 | ... | POLVO · 5 | ...                                     |   |
+-------------------------------------------------------------------------------------------------------+
```
El contenido exacto de cada tarjeta está en la sección 7.

### 4.7 Modo presentación (superpuesto a cualquier sección)

```
+-------------------------------------------------------------------------------------------------------+
|  (la sección del paso, con todo atenuado salvo el elemento resaltado)                                 |
|                                                                                                       |
|  +-------------------------------------------------------------------------------------------------+  |
|  | 3 / 7 · Polvo lognormal frente a fijo                                         [<] [>]  [Salir]  |  |
|  | Con el mismo polvo medio, el modelo fijo dice que todo va bien. Son las fluctuaciones            |  |
|  | las que cortan el enlace.                                                                        |  |
|  +-------------------------------------------------------------------------------------------------+  |
+-------------------------------------------------------------------------------------------------------+
```
Barra inferior fija (`Card` flotante). Navegación con flechas o clic; Esc para salir. Textos × 1.25; se ocultan los controles secundarios (Hardware y Simulación) y las barras de ayuda.

---

## 5. Componentes

### 5.1 De shadcn/ui

Button, Card, Tabs, Accordion, Collapsible, Slider, Input, Label, Select, ToggleGroup, Toggle, Switch, Checkbox, DropdownMenu, Tooltip, HoverCard, Popover, Dialog, AlertDialog, Alert, Badge, Separator, Progress, Skeleton, Sonner, Table, ScrollArea, Resizable, NavigationMenu y Chart.
Añado **Popover** respecto a la lista del prompt (para "Llevar a Explorar" desde una celda del mapa).

### 5.2 Propios (compuestos de shadcn o Radix)

| Componente | Base | Justificación |
|---|---|---|
| `TarjetaKpi` | Card + Badge + Tooltip | shadcn no tiene tarjeta de métrica con estado, IC y comparación A/B. |
| `TarjetaComportamiento` | Alert | Un único componente para los tres comportamientos no intuitivos, con título, dos líneas y contenido plegable opcional. |
| `ControlBeta` | Slider + Input + Switch | El Slider de shadcn es lineal; hace falta la transformación de raíz cuadrada y el rango extendido. |
| `ProgresoTrabajo` | Progress + Button | Une progreso real, estimación de tiempo y cancelar; shadcn solo da la barra. |
| `EtiquetaFlotante` | Card dentro de `Html` de drei | Etiqueta 3D con el estilo de las tarjetas. |
| `Escena3D` | React Three Fiber + drei | La escena no existe en shadcn. |
| `IndicadorPrincipal` | Badge + texto mono | Estado del enlace en la barra; compone piezas existentes. |
| `GraficoBer` | Chart (Recharts) | Configura eje log con piso 10⁻¹², marcas en superíndice, umbral y corte por FOV rotulados; se reutiliza en todas las vistas. |

---

## 6. Recorrido guiado (7 pasos)

Cifras verificadas con el motor (semilla 42). "A" y "B" son pasos con dos estados que avanzan con la misma flecha; el indicador muestra "3 / 7 · 2 de 2". Ningún paso requiere cambios de vista manuales.

| Paso | Ruta | Parámetros | Cámara y capas | Resaltado | Frase en pantalla |
|---|---|---|---|---|---|
| 1. Referencia E0 | /explorar | E0: d = 4 m, β = 0, p_b = 0, 25 °C, FOV 60° | 3D; cono, FOV, rayo, etiquetas | Escena | "Un LED a 5 m del suelo y un receptor a 1 m, justo debajo: 4 m de enlace en aire limpio." |
| 2. Enlace limpio | /explorar | igual | Lateral; igual | Panel de KPI | "Todo cumple: SNR de 43.2 dB, 33.4 dB por encima del umbral de 9.8 dB." |
| 3A. Polvo lognormal | /explorar | β = 0.2 lognormal (σ 0.35), d = 7 m | Lateral; añade polvo | KPI de outage y BER | "Con polvo que fluctúa, el enlace se cae el 27 % del tiempo (BER 1.0·10⁻²)." |
| 3B. Polvo fijo | /explorar | igual, modo fijo | igual | KPI de outage + tarjeta de comportamiento | "Con el mismo polvo medio pero fijo: outage 0 y BER 7.2·10⁻⁵. Son las fluctuaciones las que cortan el enlace." |
| 4. Bloqueo | /explorar | β = 0 fijo, d = 4 m, p_b = 0.2 | 3D; añade obstáculo | KPI de BER + tarjeta de comportamiento | "Outage 0.18, cercano a p_b. La BER (0.09) es la mitad de p_b por construcción: para el bloqueo, mira el outage." |
| 5A. Barrido E1 | /experimentos/E1 | precalculado, lognormal | — | Gráfico de outage | "A 9 m, la BER cruza 10⁻³ con muy poco polvo (β ≈ 0.02 m⁻¹)." |
| 5B. Región operativa | /region | E5 del informe; punto β = 0.2, d = 7 m (FOV 90°, lognormal) | 2D | Contorno y punto | "La frontera blanca separa dónde funciona el enlace. Con β = 0.2 m⁻¹, la distancia máxima segura es 5.8 m." |
| 6A. Wi-Fi 5 GHz | /experimentos/wifi | precalculado | — | Gráfico + aviso de limitaciones | "Wi-Fi alcanza más en este modelo, que no incluye la interferencia industrial: la ventaja principal de VLC." |
| 6B. Validación | /metodo | 1 M bits, precalculado | — | Veredicto | "7 de 7 puntos Monte Carlo caen dentro del intervalo: el detector está bien implementado." |
| 7. Cierre | /conclusiones | — | — | Tarjetas 1 y 2 | "Densificar luminarias donde hay polvo y desplegar varias para cubrir bloqueos." |

En el paso 5B, el punto se marca porque, para ese paso, el estado de Explorar se fija con FOV 90° y polvo lognormal, idéntico a E5 en lo demás (regla de P8).

---

## 7. Estados preconfigurados de Conclusiones

Cada "Ver en Explorar" carga el estado indicado. Los estados con A y B cargan además una comparación A/B, que es la forma más directa de mostrar la recomendación.

| # | Recomendación | Estado A | Estado B | Dato que la respalda |
|---|---|---|---|---|
| 1 | Limitar el alcance por luminaria en zonas con polvo | β = 0.2 lognormal, FOV 90°, d = 5.5 m | igual, d = 6.5 m | A: BER 3.7·10⁻⁴, outage 0.02. B: BER 1.2·10⁻², outage 0.29. La BER cruza 10⁻³ hacia 5.8 m. |
| 2 | Diversidad espacial contra el bloqueo | E0 con p_b = 0.2 | igual con P_t = 5 W | El margen nominal sube de 33.4 a 47.3 dB, pero el outage sigue en 0.180: más potencia no arregla el bloqueo. |
| 3 | Compromiso FOV frente a luz ambiental | E0, FOV 60°, d = 8.5 m | igual, FOV 90° | A: fuera del FOV, outage 1. B: outage 0, pero en el centro (d = 4 m) el FOV 90° cuesta 3.7 dB de SNR (43.2 frente a 39.5). |
| 4 | Gestión térmica como factor secundario | d = 6 m, β = 0.2 lognormal, FOV 90°, 25 °C | igual, 70 °C | La SNR media baja 1.6 dB y el outage pasa de 0.095 a 0.146: solo importa cerca de la transición. |
| 5 | Mantenimiento preventivo de ópticas | d = 9 m, FOV 90°, β = 0 | igual, β = 0.02 lognormal | Con solo 1.5 dB de margen nominal, una pérdida óptica pequeña lleva el outage de 0 a 0.48. |

La recomendación 5 usa una pequeña dosis de polvo como sustituto de la suciedad en la lente, que el modelo no simula; la tarjeta lo dice explícitamente.

---

## 8. Preguntas de esta fase

**F1. Conflictos de color.**
- (a) Temperatura y Wi-Fi comparten naranja. Opciones: A (R) mantener Wi-Fi en naranja (`--chart-2`, semántica actual) y dar a temperatura un rojo coral `#ff8a65`; contra: se acerca al rojo de "No cumple", aunque ese siempre va con icono y texto. B: dar a Wi-Fi el violeta (`--chart-7`) y dejar temperatura en naranja; contra: cambia la semántica de la app actual. C: dejarlo así, porque Wi-Fi y temperatura nunca aparecen en el mismo gráfico.
- (b) El cono del LED y "Atención" comparten ámbar. (R) Bajar el cono a ámbar al 18 % de opacidad: en la escena se lee como luz, no como estado.

**F2. Definición de "distancia máxima segura".** Con β = 0.2 m⁻¹ (FOV 90°), la BER cruza 10⁻³ hacia 5.8 m, pero el outage ya supera el 1 % a 5.25 m. Además, la curva de BER no es del todo monótona (ruido Monte Carlo de las colas lognormales: 9.3·10⁻⁶ a 4.5 m y 4.5·10⁻⁸ a 4.75 m).
- A (R): criterio BER ≤ 10⁻³ (el mismo que el contorno de E5), tomando el **primer** cruce desde el LED e interpolando en escala logarítmica.
- B: el criterio de outage ≤ 1 %, más estricto.
- C: mostrar las dos ("5.8 m por BER · 5.3 m por outage").

**F3. Panel derecho a 340 px.** Para que quepa sin scroll, propongo un solo gráfico de detalle a la vez (Pérdidas | Ruido | SNR) bajo los KPI. Alternativa: los tres apilados con scroll interno del panel.

**F4. Escala del mapa de calor.** (R) Claro = BER alta (sección 2.5), o mantener la lectura actual (claro = BER baja).

**F5. Titular.** ¿Variante 1, 2 (R) o 3?

**F6. Contenido del recorrido (sección 6) y de las conclusiones (sección 7).** ¿Apruebas los parámetros y las frases, o ajusto alguno?

**F7. Pendiente de la fase 0:** P23 (Python, Node e internet en el ThinkPad), antes de la fase 3.
