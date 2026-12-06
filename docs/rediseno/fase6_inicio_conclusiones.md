# Fase 6: Inicio y Conclusiones

Inicio y Conclusiones ya funcionan con datos reales. Con esto están todas las secciones de la navegación; solo falta el modo presentación (fase 7). Se arranca igual que en las fases anteriores (`npm run dev` o `npm run demo` desde `interfaz/`).

## Lo que ya funciona

### Inicio

- **Titular.** Variante 2 de la fase 1 (F5), con "Explorar el enlace" (primario) y "Ver la región operativa".
- **Escena 3D de la nave**, junto al titular. Es una composición fija: receptor a d = 6.5 m, FOV 60°, aire limpio. Se ven el cono del LED, el FOV del receptor, el rayo directo y el límite del FOV en el carril.
  - No pide nada a la API. Se gira arrastrando con el ratón.
  - No tiene zoom ni desplazamiento, para que la rueda siga moviendo la página (Inicio es la única sección con scroll de página).
  - Se descarga aparte, así que el texto aparece antes. Como en Explorar, solo se pinta cuando algo cambia (`frameloop="demand"`) y con DPR 1.
- **Cuatro tarjetas de entrada:** Explorar, Región operativa, Experimentos y Método. Cada tarjeta es un enlace con miniatura, etiqueta, título, descripción y "Abrir". Las miniaturas se dibujan con datos, sin Plotly ni una segunda escena 3D:

  | Tarjeta | Miniatura |
  |---|---|
  | Explorar | Esquema lateral en SVG de la misma composición que la escena |
  | Región operativa | Mapa E5 precalculado (lognormal), el mismo del índice de Experimentos |
  | Experimentos | Las siete claves con su nombre y el color de su factor |
  | Método | Curva semianalítica y puntos Monte Carlo del precálculo de 1 M bits |

- **Los cuatro factores:** una banda con un bloque por factor. Cada bloque lleva el color del factor, la ecuación en mono, una frase y "Ver E2", "Ver E1", "Ver E3" o "Ver E4".

  | Factor | Ecuación |
  |---|---|
  | Geometría | cosᵐφ / d² |
  | Polvo | exp(−β·d) |
  | Bloqueo | Bernoulli(p_b) |
  | Temperatura | T_j = T_a + 60 °C |

### Conclusiones

- **Las cinco recomendaciones** de `docs/assumptions.md`, cada una en una fila, y las cinco caben sin scroll a 1366 × 768. Cada fila tiene:
  - A la izquierda, la etiqueta del factor, el título, los experimentos que cita el documento y el texto.
  - En el centro, la comparación A/B con las cifras del motor.
  - A la derecha, "Ver en Explorar".
- **La comparación A/B.** Una línea dice qué comparten A y B frente a E0 (por ejemplo, "E0 con β = 0.20 m⁻¹ · polvo lognormal · FOV 90°").
  - Cada estado ocupa una fila: lo que lo distingue, el estado del enlace con icono y texto, y dos métricas. El outage siempre va con su IC.
  - Debajo, una frase corta con el dato que la tabla no dice.
- **Cifras en vivo.** Se calculan al abrir la página con las mismas consultas que Explorar: doce puntos y una curva, unos 1.5 s en este PC, con esqueletos mientras tanto.
  - Si una falla, la fila lo dice y ofrece "Reintentar".
  - La cabecera avisa de que los ajustes de Explorar no se aplican aquí.
- **"Ver en Explorar"** carga E0 con los cambios de la conclusión: A queda fijado y B es el estado actual.
  - "Modificado" lista lo que B cambia respecto de E0, y "Restablecer" vuelve a E0. El historial de deshacer empieza vacío.
  - Si Explorar tiene cambios pendientes, pide confirmación con el mismo diálogo que al cambiar de escenario ("¿Cargar la conclusión 2 en Explorar?").
  - Explorar abre con el resultado ya en caché: no repite ningún punto.

Cifras que se ven hoy (motor actual, E0 como base, 1000 realizaciones, semilla 42):

| # | A | B | Dato |
|---|---|---|---|
| 1 | d = 5.5 m: BER 1.6·10⁻⁴, outage 0.019 | d = 6.5 m: BER 9.7·10⁻³, outage 0.288 | La BER cruza 10⁻³ a 5.9 m |
| 2 | P_t = 1 W: margen 33.4 dB, outage 0.180 | P_t = 5 W: margen 47.3 dB, outage 0.180 | El margen sube 13.9 dB y el outage no se mueve |
| 3 | FOV 60° a 8.5 m: fuera del FOV, outage 1.000 | FOV 90°: SNR 13.3 dB, outage 0.000 | En el centro, el FOV de 90° cuesta 3.7 dB de SNR (43.2 frente a 39.5 dB) |
| 4 | 25 °C: SNR 16.2 dB, outage 0.095 | 70 °C: SNR 14.6 dB, outage 0.146 | La SNR media baja 1.6 dB |
| 5 | β = 0: margen 1.5 dB, outage 0.000 | β = 0.02 m⁻¹: outage 0.484 | Con 1.5 dB de margen, un poco de polvo dispara el outage |

Respecto de las cifras de la fase 1 (sección 7) hay diferencias pequeñas de Monte Carlo:
- En la conclusión 1, la BER es 1.6·10⁻⁴ y 9.7·10⁻³, frente a 3.7·10⁻⁴ y 1.2·10⁻².
- El cruce está en 5.9 m, frente a 5.8 m.

Como las cifras se calculan en vivo, siempre coinciden con lo que muestra Explorar.

## Cambios fuera de las dos secciones

- **Escena 3D.** Las piezas que no dependen del estado de Explorar (nave, LED, conos, carril, polvo y receptor) pasan de `Escena3D.tsx` a `explorar/escena/piezas.tsx`. Las usan Explorar y la portada. Explorar no cambia.
- **Consultas de Explorar.** `opcionesPunto` y `opcionesCurva` salen de `usePunto` y `useCurva` para que Conclusiones las comparta. Así se llena la misma caché.
- **Almacén de Explorar.** Nueva acción `cargarComparacion(referencia, a, b)`.
- **Carga de escenarios.** `useCargaEscenario` admite `comparacion` y `nombre`. Con nombre, el diálogo dice "¿Cargar la conclusión 2 en Explorar?" y el botón, solo "Cargar".
- **Minigráfico de Experimentos.** Admite un alto (`alto`, por defecto el del índice), para reutilizarlo en Inicio.
- **Método.** Constante `BITS_PRECALCULO` (1 M) compartida entre Método y la miniatura de Inicio.
- **Retirada.** Se quita `PendienteDeFase.tsx`, el aviso de "sección en construcción": ya no queda ninguna sección sin hacer.
- Sin cambios en la API, en `src/vlc` ni en `tests/`.

## Estructura nueva

```
interfaz/src/
  inicio/
    contenido.ts          tarjetas de entrada y los cuatro factores
    EscenaPortada.tsx     escena 3D fija de la portada (carga diferida)
    Miniaturas.tsx        miniaturas de las tarjetas, dibujadas con datos
    inicio.test.ts
  conclusiones/
    contenido.ts          las cinco recomendaciones con sus estados A y B
    contenido.test.ts     comprobación contra docs/assumptions.md
    cifras.ts             rótulos de A y B, cifras de un punto y frase del dato (funciones puras)
    conclusiones.test.ts
    consultas.ts          cifras en vivo (mismas consultas que Explorar)
    TarjetaConclusion.tsx
  explorar/escena/piezas.tsx
```

## Componentes propios y por qué

| Componente | Base | Por qué |
|---|---|---|
| `EscenaPortada` | React Three Fiber y las piezas de la escena de Explorar | La escena no existe en shadcn; reutiliza las piezas en lugar de duplicarlas |
| `MiniaturaEntrada` | SVG, Recharts (Chart de shadcn) y el minigráfico de Experimentos | shadcn no tiene miniaturas de datos; se componen con lo que ya usa la app |
| `TarjetaConclusion` | Card, Button, Skeleton y la etiqueta de estado | Ninguna pieza de shadcn junta texto, tabla A/B en vivo y acción en una fila |

## Decisiones técnicas de esta fase

Además de las cuatro que elegiste al empezar (composición fija, miniaturas con datos, cifras en vivo y E0 más cambios), estas son mías y conviene que las revises:

| Tema | Decisión | Motivo |
|---|---|---|
| Conclusiones en filas, no en rejilla | Una fila por conclusión, a todo el ancho | En rejilla, el texto del documento y la tabla A/B no cabían sin scroll; a todo el ancho, el texto ocupa tres líneas como mucho |
| Frase del dato | Corta, con lo que la tabla no dice | La versión larga repetía las cifras de la tabla y no cabía. Las cifras de la frase también son en vivo |
| Conclusión 5, estado A | Polvo lognormal con β = 0 en lugar de polvo fijo | Con β = 0 dan exactamente lo mismo (comprobado con el motor), y así A y B solo difieren en β |
| Texto del documento | Transcrito con la notación de la interfaz (β, ≤, 10⁻³) y la primera letra en mayúscula | Como en Método; la prueba lo compara con el documento |
| Etiquetas de las conclusiones | Polvo 1, Bloqueo 2, Geometría 3, Temperatura 4, Polvo 5 | Las del boceto de la fase 1 (4.6) |
| Tarjetas de Inicio | Toda la tarjeta es el enlace | Más fácil de pulsar; "Abrir" queda como indicación visual |
| Escena de la portada | Sin etiquetas flotantes | El pie de la escena ya dice qué se ve; las etiquetas recargaban el lienzo |

## Pruebas

| Dónde | Pruebas | Qué cubren |
|---|---|---|
| `conclusiones/contenido.test.ts` | 3 | Títulos, experimentos y textos frente a `docs/assumptions.md` |
| `conclusiones/conclusiones.test.ts` | 8 | Rótulos de A y B frente a E0, que los estados caben en los controles de Explorar, cifras de un punto y la frase de cada conclusión (con sus casos alternativos) |
| `inicio/inicio.test.ts` | 2 | Tarjetas que llevan a secciones existentes y el experimento de cada factor |
| `explorar/explorar.test.ts` | 1 nueva | `cargarComparacion`: B actual, A fijado, referencia, historial vacío y "Restablecer" |

Total: 320 pruebas en Vitest (306 antes) y 86 en pytest, sin cambios. Las 44 originales siguen intactas, igual que `src/vlc`. TypeScript (app y pruebas) y oxlint, sin avisos.

## Verificado en el navegador (1366 × 650)

- **Inicio.**
  - Se ven la escena, las cuatro miniaturas y la banda de factores.
  - La escena gira al arrastrar, y la rueda sobre ella desplaza la página.
  - En producción, Inicio no descarga Plotly.
- **Conclusiones.**
  - Las cinco caben (606 de 606 px), sin textos cortados.
  - Las cifras llegan en unos 1.5 s en la build de producción.
- **"Ver en Explorar".**
  - Conclusión 1: Explorar muestra A en 5.5 m y B en 6.5 m con las mismas cifras.
  - Conclusión 2: con cambios pendientes, sale el diálogo y, al confirmar, carga P_t = 5 W con el obstáculo visible.
  - Conclusión 4: Explorar abre sin pedir ningún punto a la API (todo desde la caché).
- **Sin regresiones.** El índice de Experimentos sigue a 606 de 606 px con sus minigráficos, y Explorar dibuja la escena con las piezas movidas.

## Limitaciones conocidas

- **Cifras de Conclusiones.** Necesitan la API. Sin ella, las filas muestran el error y "Reintentar"; los textos del documento se ven igual.
- **Conclusiones encadenadas.** Tras abrir una conclusión, Explorar queda "Modificado" respecto de E0. Abrir otra pide confirmación, aunque no hayas tocado nada, porque los cambios de la primera cuentan como pendientes. Es lo acordado ("E0 más cambios"). Cómo cargan los pasos del recorrido guiado se decidirá en la fase 7.
- **three.js en Inicio.** Pesa unos 930 kB sin comprimir y se descarga en Inicio (antes, solo en Explorar). Va en un fragmento aparte que comparten las dos secciones, así que al pasar a Explorar ya está cargado.

## Pendiente de ti: prueba en el ThinkPad (con las de las fases 4 y 5)

Con la build de producción, abre http://127.0.0.1:8000/ y:

1. Gira la escena de la portada y desplaza la página con la rueda.
2. Abre Conclusiones y fíjate en cuánto tardan en aparecer las cifras.
3. Pulsa "Ver en Explorar" en cualquiera de ellas.

Me interesa saber si la escena gira con fluidez y cuánto tardan las cifras.
