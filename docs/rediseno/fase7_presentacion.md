# Fase 7: Modo presentación (recorrido guiado)

El botón "Presentar" de la barra superior ya funciona. Abre un recorrido de 7 pasos por la aplicación, con las cifras del motor en pantalla, y al salir deja todo como estaba. Se arranca igual que en las fases anteriores (`npm run dev` o `npm run demo` desde `interfaz/`).

## Lo que ya funciona

- **Entrada.** "Presentar" (en cualquier sección) guarda lo que tenías y precarga todo el recorrido. Una barra muestra el progreso (41 tareas: consultas de los diez estados y los fragmentos diferidos, incluidos la escena 3D y Plotly). Tarda unos segundos la primera vez; después ningún paso espera.
- **Barra del recorrido.** Va abajo, como una Card flotante, con:
  - "3 / 7 · Polvo lognormal" y, en los pasos con dos estados, "1 de 2";
  - la frase del paso, en letra grande (18 px frente a 14);
  - [<] [>] y "Salir", más la indicación "Flechas para avanzar · Esc para salir".
- **Teclado.** Flechas izquierda y derecha (también RePág y AvPág, las que mandan los mandos de presentación) y Esc para salir.
  - Las flechas se capturan antes que la escena 3D: durante el recorrido no mueven el receptor.
  - Dentro de un campo de texto o un deslizador, las flechas siguen siendo suyas.
  - Con un diálogo o un desplegable abierto, Esc lo cierra a él y no sale del recorrido.
- **Foco.** Lo que el paso resalta queda con un contorno y el resto se atenúa. Si hace falta, la página se desplaza para que se vea entero. El foco no captura el ratón: se puede seguir girando la escena o pasar por los gráficos.
- **Aumento selectivo.** Se ocultan los grupos Hardware y Simulación de Explorar y la barra de ayuda de la escena. Crecen ×1.25 los valores de los KPI, el veredicto de Método y la barra "Tu punto" de Región. Los trazos de los gráficos resaltados pasan de 2 a 3 px. Nada más cambia de tamaño, así que todo sigue cabiendo en 1366 × 768.
- **Salida.** Esc o "Salir" te devuelven a la ruta en la que estabas y reponen:
  - Explorar: parámetros, A fijado, cámara, capas, paneles y el historial de deshacer;
  - Región: mapa, vista, modo y realizaciones;
  - Método: pestaña, bits y semilla;
  - las selecciones de cada experimento.

  Mientras dura el recorrido, el historial de Explorar queda en pausa, así que los pasos no se apilan en deshacer.

## Los diez estados, con las cifras que se ven ahora

Las cifras se calculan con el motor (semilla 42) y salen de la misma caché que pinta la página: la frase nunca discrepa de la pantalla.

| Paso | Sección y estado | Cámara y capas | Resaltado | Frase (cifras en vivo) |
|---|---|---|---|---|
| 1 / 7 Referencia E0 | Explorar, E0 | 3D; cono, FOV, rayo, etiquetas, rejilla | Escena | "Un LED a 5 m del suelo y un receptor a 1 m, justo debajo: 4 m de enlace en aire limpio." |
| 2 / 7 Enlace limpio | igual | Lateral | Bloque de KPI | "Todo cumple: SNR de 43.2 dB, 33.4 dB por encima del umbral de 9.8 dB." |
| 3 / 7 Polvo lognormal (1 de 2) | β = 0.2 lognormal (σ 0.35), d = 7 m | Lateral; más polvo | KPI de outage y BER | "Con polvo que fluctúa, el enlace se cae el 27 % del tiempo (BER 1.0·10⁻²)." |
| 3 / 7 Polvo fijo (2 de 2) | igual, polvo fijo | igual | KPI de outage y tarjeta "Con polvo fijo..." | "Con el mismo polvo medio pero fijo: outage 0 y BER 7.2·10⁻⁵. Son las fluctuaciones las que cortan el enlace." |
| 4 / 7 Bloqueo | β = 0, d = 4 m, p_b = 0.2 | 3D; más obstáculo | KPI de BER y tarjeta "Con bloqueo..." | "Outage 0.18, cercano a p_b. La BER (0.09) es la mitad de p_b por construcción: para el bloqueo, mira el outage." |
| 5 / 7 Barrido E1 (1 de 2) | Experimento E1, precalculado lognormal | — | Gráfico de outage | "A 9 m, la BER cruza 10⁻³ con muy poco polvo (β ≈ 0.018 m⁻¹)." |
| 5 / 7 Región operativa (2 de 2) | Región, E5 del informe en 2D; punto β = 0.2, d = 7 m, FOV 90°, lognormal | — | Mapas y "Tu punto" | "La frontera blanca separa dónde funciona el enlace. Con β = 0.2 m⁻¹, la distancia máxima segura es 5.9 m." |
| 6 / 7 Wi-Fi 5 GHz (1 de 2) | Experimento Wi-Fi, precalculado | — | Aviso de limitaciones y gráficos | "Wi-Fi alcanza más en este modelo, que no incluye la interferencia industrial: la ventaja principal de VLC." |
| 6 / 7 Validación (2 de 2) | Método, validación de 1 M bits, semilla 42 | — | Veredicto | "7 de 7 puntos Monte Carlo caen dentro del intervalo: el detector está bien implementado." |
| 7 / 7 Cierre | Conclusiones | — | Conclusiones 1 y 2 | "Densificar luminarias donde hay polvo y desplegar varias para cubrir bloqueos." |

Sin el recorrido harían falta 2 cambios de vista a mano (a lateral en el paso 2 y a 3D en el 4). El límite del prompt es 4.

Hay dos cifras que difieren del texto de la fase 1:

- **Paso 5 (Barrido E1).** β ≈ 0.018 m⁻¹ en lugar de 0.02. Es el cruce interpolado en log₁₀ BER: a β = 0.0175 la BER es 9.97·10⁻⁴ y a 0.02 es 1.35·10⁻³.
- **Paso 5 (Región operativa).** 5.9 m en lugar de 5.8. Es el cruce de 5.87 m redondeado a un decimal, como en Región y Conclusiones.

## Cambios fuera del recorrido

- **Marcas `data-presentacion`.** Las llevan los elementos que el recorrido resalta:
  - en Explorar, la escena, el bloque de KPI, los KPI de outage y BER, y las tarjetas de comportamiento;
  - el panel de cada métrica en los experimentos, y el aviso y los gráficos de Wi-Fi;
  - los mapas y "Tu punto" en Región;
  - el veredicto en Método y cada conclusión.

  `TarjetaKpi` gana la propiedad `marca` para esto. Las marcas no cambian nada fuera del modo presentación.
- **Marca `data-oculto-en-presentacion`.** Va en los grupos Hardware y Simulación y en la ayuda de la escena.
- **Consultas reutilizables.** Las consultas de experimentos, escenarios, precálculos, validación Monte Carlo, curva analítica, diferencias de Región, validación de parámetros y geometría pasan a `queryOptions` exportadas. La precarga usa así exactamente las mismas claves que las páginas. Los hooks siguen igual.
- **Botón "Presentar".** Ya está activo; mientras dura el recorrido queda deshabilitado.

## Estructura nueva

```
interfaz/
  e2e/recorrido.spec.ts          prueba de humo (Playwright)
  playwright.config.ts
  src/presentacion/
    estado.ts                    almacén mínimo (lo leen el marco y la navegación)
    almacen.ts                   entrar (guardar), aplicar un paso, salir (reponer)
    guion.ts                     los diez estados, sus frases y el cruce de E1
    precarga.ts                  consultas y fragmentos de todo el recorrido
    cifras.ts                    cifras de la frase desde la caché
    Foco.tsx                     capa que atenúa todo salvo lo resaltado
    BarraPresentacion.tsx        barra, teclado y navegación entre pasos
    presentacion.test.ts
```

El guion, la precarga y la barra van en su propio fragmento (11.6 kB) y solo se descargan al pulsar "Presentar". El fragmento principal queda en 480 kB (478 antes).

## Componentes propios y por qué

| Componente | Base | Por qué |
|---|---|---|
| `BarraPresentacion` | Card, Button, Badge, Progress y Skeleton | shadcn no tiene un control de recorrido; se compone con piezas existentes |
| `Foco` | SVG con máscara | shadcn no tiene un foco que atenúe la pantalla salvo varios elementos; un SVG fijo que no captura el puntero es lo más ligero |

## Decisiones técnicas de esta fase

Además de las cuatro que elegiste al empezar (aumento selectivo, reponer el estado al salir, Playwright con el navegador instalado y cifras en vivo), estas son mías y conviene que las revises:

| Tema | Decisión | Motivo |
|---|---|---|
| Sitio de la barra | Debajo del área principal, no encima | Así no tapa nada: la sección se encoge 97 px (de 606 a 509 a 1366 × 650) y Explorar sigue sin scroll. Se ve igual que una Card flotante |
| Título de cada estado | Uno por estado ("Polvo lognormal", "Polvo fijo") con "1 de 2" | Es la tabla de la fase 1; un título común para A y B decía menos |
| Carga de los pasos | Sin diálogo de confirmación | Lo que tenías se guarda al entrar y se repone al salir, así que no se pierde nada |
| Navegación manual durante el recorrido | Permitida | Puedes salirte a otra sección para responder una pregunta; la siguiente flecha vuelve al recorrido |
| Último paso | La flecha no hace nada y la barra dice "Fin del recorrido" | Salir es siempre una acción explícita |
| Navegador de la prueba de humo | Chrome por defecto; en este Windows, Edge con `NAVEGADOR_PRUEBAS=msedge` | Aquí no hay Chrome instalado. Edge también es Chromium y tampoco descarga nada |
| Trazos de Plotly | Siguen a 2 px | Solo crecen los de Recharts. Las líneas de Plotly son atributos del gráfico y habría que volver a dibujarlo |

## Pruebas

| Dónde | Pruebas | Qué cubren |
|---|---|---|
| `presentacion/presentacion.test.ts` | 13 | Ver abajo |
| `e2e/recorrido.spec.ts` (Playwright) | 1 | Ver abajo |

**Vitest (`presentacion.test.ts`), 13 pruebas:**

- Guion: 7 pasos y 10 estados en orden, rutas que existen, como mucho 4 cambios de vista, parámetros dentro de los controles, y 3A y 3B solo difieren en el modo de polvo.
- Cada elemento resaltado está marcado en algún componente.
- Las frases con cifras de ejemplo, y sin frase mientras faltan datos.
- El cruce de E1.
- Entrar y salir: se repone todo y deshacer sigue donde estaba.
- Cámara, capas y panel de cada paso.

**Prueba de humo (`e2e/recorrido.spec.ts`):**

- Abre Inicio, pulsa "Presentar" y recorre los diez estados con la flecha.
- En cada uno comprueba la ruta, el indicador, el título, la frase y el foco.
- Comprueba que la flecha no pasa del último paso y que Esc vuelve a Inicio.
- Falla si hay un error en la consola o si algún paso pide algo a la API después de la precarga.

Se lanza con `npm run prueba:humo`. Pasa en 4 s (aquí, con `NAVEGADOR_PRUEBAS=msedge`).

**Totales.** 333 pruebas en Vitest (320 antes) y 86 en pytest, sin cambios. Las 44 originales siguen intactas, igual que `src/vlc`. TypeScript (app, pruebas y configuración) y oxlint, sin avisos. Dependencia nueva de desarrollo: `@playwright/test`, sin navegadores descargados.

## Verificado en el navegador (1366 × 650)

- Los diez estados en orden:
  - Explorar se encoge sin scroll.
  - En Región se ven a la vez los mapas y "Tu punto", con el punto marcado.
  - Las cinco conclusiones siguen visibles, con 1 y 2 resaltadas.
- Tras la precarga, la única petición que quedaba fuera era la lista de escenarios de la barra de Explorar. Ya está incluida, y la prueba de humo lo vigila.
- Prueba de salida:
  1. Preparé Explorar con la vista superior y d = 5 m.
  2. Entré en el recorrido, avancé tres pasos y pulsé Esc.
  3. Volvió la vista superior con d = 5 m, SNR 35.4 dB y "Modificado".
  4. Ctrl+Z llevó d a 4.75 m, el paso anterior al recorrido.

## Limitaciones conocidas

- **Precarga.** Necesita la API. Si falla, la barra muestra el error con "Reintentar" y "Salir", y el recorrido no empieza con datos a medias.
- **Navegación manual.** Si te sales a otra sección, el foco desaparece hasta que vuelves con la flecha.
- **Prueba de humo.** La he pasado contra el servidor de desarrollo, no contra la build de producción. En la build, los fragmentos se precargan con el mismo `import()`.

## Pendiente de ti: prueba en el ThinkPad (con las de las fases 4 a 6)

Con la build de producción, abre http://127.0.0.1:8000/ y:

1. Pulsa "Presentar" y fíjate en cuánto tarda la preparación.
2. Recorre los siete pasos con las flechas (o con un mando de presentaciones, si tienes) y sal con Esc.
3. Si quieres pasar la prueba de humo allí: `npm run prueba:humo` desde `interfaz/` (usa el Chrome instalado).

Me interesa saber cuánto tarda la preparación y si las transiciones de cámara de los pasos 2 y 4 van fluidas.
