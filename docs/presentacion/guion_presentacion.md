# Guion de la presentación, alineado con el enunciado

Guion de la exposición oral del Proyecto 2, "Simulación de un sistema VLC en un entorno industrial/hostil", ordenado según lo que pide el enunciado.

- **Duración:** 15 minutos más preguntas (11 de diapositivas y casi 4 de demo).
- **Diapositivas:** las 19 de siempre (https://claude.ai/artifact/Tcyg4w5NNQVGjagYn5YG8B). Este guion sigue su orden.
- **Material relacionado:**
  - [guia_de_uso.md](guia_de_uso.md): cómo manejar la app, paso a paso.
  - [modulos_y_calculos.md](modulos_y_calculos.md): qué significa cada módulo y cada cálculo, para defenderlo.
  - [guion_y_preguntas.md](guion_y_preguntas.md): banco de preguntas con respuestas modelo y rúbrica de práctica.

Todas las cifras salen del simulador con semilla 42 y son las mismas que muestra la app.

---

## 1. Qué pide el enunciado y dónde lo cubrimos

Conviene decir esta correspondencia en voz alta en la diapositiva 3 y repetirla al cerrar: el evaluador comprueba punto por punto.

### Objetivos

| Objetivo del enunciado | Qué hicimos | Diapositivas | En la app |
|---|---|---|---|
| 1. Diseñar y simular VLC en condiciones industriales (temperaturas extremas, polvo, obstáculos) | Enlace OOK de 1 Mb/s en una nave de 20 × 20 m con tres fenómenos: polvo (Beer-Lambert lognormal), bloqueo (Bernoulli) y temperatura (LED y ruido térmico) | 4, 5, 6 | Explorar |
| 2. Evaluar eficiencia y confiabilidad | Eficiencia = BER media; confiabilidad = probabilidad de interrupción (outage) con intervalo de confianza | 3, 8 a 13 | Explorar, Experimentos |
| 3. Identificar desafíos y limitaciones | Cada fenómeno aislado (E1 a E4) y combinado (E6); límites del modelo dichos de forma explícita | 9 a 13, 18 | Experimentos, Método |
| 4. Resultados y recomendaciones prácticas | Región operativa segura y cinco recomendaciones con cifras | 10, 17 | Región operativa, Conclusiones |

### Entregables

| Entregable | Cómo lo cumplimos |
|---|---|
| 1. Datos y métricas, hasta dos, y si es posible una comparación | **Dos métricas:** BER media y outage. **Comparación:** Wi-Fi de 5 GHz con el mismo escenario. Los datos están en `results/data/*.csv` y se descargan en CSV desde cada gráfico de la app. |
| 2. Recomendaciones de eficiencia y confiabilidad | Las cinco de la sección Conclusiones (diapositiva 17), cada una con su experimento de respaldo. |
| 3. Presentación oral con demostración | Demo en vivo con el recorrido guiado (botón **Presentar**), diapositiva 16. |

### Criterios de evaluación

| Criterio | Qué mostrar para puntuar |
|---|---|
| Calidad de la simulación | Modelo con base bibliográfica (IEEE, MDPI y ScienceDirect: referencias R1 a R16); Monte Carlo reproducible con semilla fija; validación del detector con un millón de bits por punto (7 de 7 dentro del IC); 44 pruebas automáticas del motor. |
| Comprensión de los desafíos industriales | Explicar *por qué* afecta cada fenómeno: el polvo atenúa de forma exponencial, el bloqueo corta todo aunque sobre potencia y el calor baja la potencia del LED. Y saber cuál domina: el polvo fija el alcance y el bloqueo, la disponibilidad. |
| Creatividad en la resolución | Polvo lognormal en lugar de fijo (el fijo esconde los cortes); región operativa como regla de diseño; app interactiva con escena 3D y comparación A/B. |
| Presentación de resultados | Cada afirmación con su cifra; demo que reproduce en vivo las figuras de las diapositivas. |
| Propuestas prácticas y eficientes | Espaciamiento de luminarias según el polvo; diversidad espacial en lugar de más potencia; FOV a la medida de la celda; disipación térmica; limpieza de ópticas. |

---

## 2. Plan de tiempos

| # | Diapositiva | Desde | Dura | Quién | Idea que debe quedar | Enunciado |
|---|---|---|---|---|---|---|
| 1 | Portada | 0:00 | 0:30 | A | Qué simulamos y con qué métricas | — |
| 2 | Motivación | 0:30 | 1:00 | A | VLC evita la interferencia electromagnética, pero sufre polvo, bloqueo y calor | Objetivo 1 |
| 3 | Pregunta y métricas | 1:30 | 0:45 | A | BER = eficiencia; outage = confiabilidad; umbral γ_th = 9.80 dB | Objetivo 2, entregable 1 |
| 4 | Escenario | 2:15 | 0:45 | A | 4 m de altura útil, d de 4 a 9 m, FOV de 60° o 90° | Objetivo 1 |
| 5 | Modelo físico | 3:00 | 1:15 | A | Cadena transmisor → canal → receptor → decisión | Objetivo 1 |
| 6 | Modelos del entorno | 4:15 | 0:45 | A | Polvo lognormal, bloqueo Bernoulli, temperatura lineal | Objetivo 1 |
| 7 | Arquitectura | 5:00 | 0:45 | B | Núcleo modular, YAML, 44 pruebas, la app usa el mismo código | Calidad |
| 8 | E0 referencia | 5:45 | 0:30 | B | 43.2 dB de SNR, 33.4 dB de margen | Objetivo 2 |
| 9 | E1 polvo | 6:15 | 0:45 | B | A 9 m basta β ≈ 0.02 m⁻¹ para romper el enlace | Objetivo 3 |
| 10 | E5 región segura | 7:00 | 0:45 | B | Alcance máximo según el polvo | Objetivo 4 |
| 11 | E3 bloqueo | 7:45 | 0:30 | B | Outage ≈ p_b; subir la potencia no ayuda | Objetivo 3 |
| 12 | E4 temperatura | 8:15 | 0:25 | B | −1.6 dB: factor secundario | Objetivo 3 |
| 13 | E6 combinado | 8:40 | 0:40 | B | 13 % de outage con todo a la vez | Objetivo 3 |
| 14 | Validación Monte Carlo | 9:20 | 0:30 | A | 7 de 7 puntos dentro del IC | Calidad |
| 15 | Wi-Fi | 9:50 | 0:30 | A | Comparación parcial, sesgada a favor de Wi-Fi | Entregable 1 |
| 16 | Demo en vivo | 10:20 | 3:40 | A + B | La app reproduce todo lo anterior | Entregable 3 |
| 17 | Recomendaciones | 14:00 | 0:40 | B | Densificar, diversidad, FOV, calor, limpieza | Entregable 2, objetivo 4 |
| 18 | Conclusiones | 14:40 | 0:40 | B | Qué domina cada cosa y límites honestos | Objetivo 3 |
| 19 | Preguntas | 15:20 | — | A + B | — | — |

**Reparto:** el enunciado permite como mucho dos integrantes. A presenta el problema y el modelo; B, los resultados. En la demo uno maneja la app y el otro narra. Si presentas solo, haz las dos partes y usa la versión de 10 minutos si el tiempo es justo.

**Puntos de control del reloj:** 5:00 al acabar la diapositiva 6 y 10:20 al empezar la demo. Si vas más de 30 s tarde, recorta según la sección 5.

---

## 3. Texto por diapositiva

No lo memorices palabra por palabra. Memoriza la idea y la cifra de cada diapositiva; el resto sale solo.

**[0:00] 1. Portada.**
> Buenos días. Somos [nombres]. Presentamos un simulador de un enlace de comunicación por luz visible, VLC, dentro de una nave industrial. La pregunta es simple: si usamos las luminarias del techo para transmitir datos, ¿qué tan bien funciona el enlace cuando hay polvo, cuando algo tapa la luz y cuando hace calor? Lo medimos con dos métricas, la tasa de error de bit y la probabilidad de interrupción, lo comparamos con Wi-Fi y al final lo mostramos en vivo.

**[0:30] 2. Motivación.**
> En la Industria 4.0 las máquinas necesitan comunicarse de forma fiable. Las luminarias ya están en el techo, la luz no ocupa espectro de radio y no la afecta la interferencia electromagnética de motores y variadores, que es el gran problema de la radio en una planta. Pero un entorno industrial es hostil para la luz por tres motivos: el polvo la atenúa por el camino; un AGV, una grúa o una persona pueden cortar la línea de vista; y el LED emite menos cuando se calienta. Son justo los tres fenómenos que pide el enunciado: polvo, obstáculos y temperaturas extremas.

**[1:30] 3. Pregunta y métricas.**
> ¿Hasta qué distancia y con qué confiabilidad funciona un enlace OOK de 1 Mb/s cuando se suman los tres efectos? El enunciado pide hasta dos métricas y usamos exactamente dos. La primera es la BER media, que mide eficiencia: qué fracción de bits llega mal. Nuestro objetivo es 10⁻³, uno de cada mil. La segunda es el outage, que mide confiabilidad: en qué fracción del tiempo el enlace está por debajo del mínimo aceptable. Ese mínimo, γ_th, es la relación señal-ruido que da exactamente BER = 10⁻³ con OOK: 9.80 dB. Así las dos métricas usan el mismo criterio. Además, comparamos con Wi-Fi de 5 GHz.

**[2:15] 4. Escenario.**
> Una nave de 20 × 20 m con techo a 5 m. El LED está en el techo apuntando hacia abajo y el receptor, a 1 m del suelo mirando hacia arriba: 4 m de separación vertical. Al alejar el receptor hacia un lado, la distancia crece según d² = 4² + x², y estudiamos de 4 a 9 m. El LED emite 1 W óptico a 25 °C de unión, con un semiángulo de 60°. El receptor es un fotodiodo de 1 cm². Un detalle importante: con un campo de visión, FOV, de 60°, el receptor deja de ver el LED a partir de unos 8 m. Por eso los experimentos que llegan a 9 m usan 90°, y siempre decimos qué FOV usamos.

**[3:00] 5. Modelo físico.**
> El modelo es una cadena de cuatro bloques. Primero, el transmisor: la potencia del LED baja de forma lineal con la temperatura de su unión. Segundo, el canal: la ganancia de línea de vista de un emisor Lambertiano, que depende de la distancia y de los ángulos; la multiplicamos por e^(−βd), la ley de Beer-Lambert para el polvo, y por b, que vale cero si algo bloquea la luz. Tercero, el receptor: convierte la luz en corriente y suma dos ruidos, el shot, por la propia luz y la luz ambiental, y el térmico, por la resistencia del amplificador. De ahí sale la SNR. Cuarto, la decisión: OOK con umbral a mitad de nivel, y la tasa de error es Q(√SNR). Encima corre un Monte Carlo: en cada punto sorteamos entre 1000 y 2000 estados del entorno con semilla fija, así que todo es reproducible.

**[4:15] 6. Modelos del entorno.**
> El polvo es β, el coeficiente de extinción. No lo dejamos fijo: lo sorteamos con una distribución lognormal con σ_ln = 0.35 alrededor de su media, porque la concentración de polvo fluctúa. El bloqueo es una moneda cargada: en cada instante la línea de vista está tapada con probabilidad p_b. La temperatura de unión del LED es la ambiente más 60 °C, por su propio calor. ¿Por qué lognormal y no fijo? Con β fijo todas las realizaciones son iguales y el outage solo puede valer 0 o 1. La fluctuación da un outage gradual y, como veremos en la demo, revela cortes que el modelo fijo esconde.

**[5:00] 7. Arquitectura.**
> Está hecho en Python. El núcleo, `src/vlc`, separa transmisor, canal, receptor y métricas, y cada fenómeno del entorno es un proceso intercambiable. Cada experimento es un fichero YAML que hereda de una configuración base, y un solo comando regenera todos los resultados. Tiene 44 pruebas automáticas. Sobre ese núcleo construimos una app web con escena 3D: llama a las mismas funciones, así que no hay una segunda copia de la física que pueda dar números distintos.

**[5:45] 8. E0, referencia.**
> Receptor justo debajo del LED, a 4 m, sin polvo, sin bloqueo y a 25 °C: SNR de 43.2 dB contra un umbral de 9.8 dB, es decir, 33.4 dB de margen. Con FOV de 90° la misma referencia baja a 39.5 dB, por la menor ganancia del concentrador y la mayor luz ambiental. En condiciones ideales el enlace sobra.

**[6:15] 9. E1, polvo.**
> Ahora el receptor está a 9 m y subimos el polvo poco a poco. La BER cruza 10⁻³ con β de solo 0.018 m⁻¹, muy poco polvo. El outage pasa de un 2 % con β = 0.01 a casi la mitad con 0.02 y al 87.5 % con 0.03. La transición es brusca porque la atenuación es exponencial con la distancia: a 9 m, cada centésima de β quita 0.8 dB de SNR, y el margen era solo de 1.5 dB.

**[7:00] 10. E5, región segura.**
> Este mapa cruza polvo y distancia y marca la frontera donde la BER vale 10⁻³. En aire limpio llegamos a 9 m o más; con β = 0.1, a unos 7 m; con 0.2, a 5.5 o 6 m; con 0.3, a 4.5 m; y desde 0.45 ni siquiera a 4 m. Esto es una regla de diseño directa: según el polvo de cada zona, cuánto pueden separarse las luminarias.

**[7:45] 11. E3, bloqueo.**
> Aire limpio a 4 m, con bloqueo aleatorio. El outage sigue casi exacto la recta p_b: 10.3 % con p_b = 0.10 y 30.8 % con 0.30, con intervalos de Wilson y 2000 realizaciones. Lo importante: subir la potencia no sirve, porque cuando algo tapa la luz no llega nada. La solución es la diversidad espacial: varias luminarias que vean al receptor desde ángulos distintos.

**[8:15] 12. E4, temperatura.**
> Entre 25 y 70 °C ambiente la SNR cae 1.6 dB. Casi todo viene del LED, que emite menos al calentarse, y no del ruido térmico del receptor, que es unas 200 veces menor que el shot. En el caso base la BER ni se mueve; cerca del límite, a 6 m con β = 0.2 fijo, sube de 1.1·10⁻⁸ a 1.5·10⁻⁶, todavía bajo el umbral. La temperatura recorta margen, pero sola no rompe el enlace.

**[8:40] 13. E6, combinado.**
> Lo que pasaría de verdad en una planta: todo a la vez. A 6 m con β = 0.15, p_b = 0.10 y 65 °C. Por separado, el polvo da 1.7 % de outage, el bloqueo 10.1 % y la temperatura 0. Juntos, 13.1 %, más que la suma, porque el calor y la distancia dejan menos margen y fluctuaciones de polvo que antes no cruzaban el umbral ahora sí. Los desafíos interactúan.

**[9:20] 14. Validación.**
> ¿Cómo sabemos que la fórmula de la BER está bien implementada? Simulamos un millón de bits por punto, con ruido gaussiano, umbral y conteo de errores. En 7 de 7 puntos la curva teórica cae dentro del intervalo de confianza del 95 %. Esto valida el detector, no el canal real: para eso harían falta mediciones.

**[9:50] 15. Wi-Fi.**
> El enunciado pide, si es posible, comparar con otra tecnología. Usamos Wi-Fi de 5 GHz con un modelo de pérdidas de dos pendientes de la literatura. Wi-Fi tiene más de 60 dB de SNR en todo el rango y el polvo no le afecta, mientras que VLC cae a unos 6.5 m con β = 0.2. Pero lo decimos claro: el modelo de radio no incluye la interferencia electromagnética industrial ni el multitrayecto, que son justo sus puntos débiles en una fábrica. La comparación favorece a Wi-Fi. La conclusión correcta es que VLC es complementario: conviene donde hay mucha interferencia y poco polvo.

**[10:20] 16. Demo en vivo.** Ver la sección 4.

**[14:00] 17. Recomendaciones.**
> Cinco recomendaciones prácticas. Una: densificar luminarias en zonas con polvo; con β = 0.2 el alcance baja a unos 6 m, así que el espaciamiento horizontal debe ser de 5 a 6 m. Dos: contra el bloqueo, diversidad espacial, no más potencia. Tres: elegir el FOV según la celda; 90° evita el corte a 8 m pero cuesta 3.7 dB, que se compensan con filtros ópticos. Cuatro: disipar bien el calor del LED; es secundario, pero en zonas límite puede empujar el enlace sobre el umbral. Cinco: limpiar las ópticas, porque el polvo sobre la lente actúa como más β.

**[14:40] 18. Conclusiones.**
> El polvo fija el alcance; el bloqueo fija la disponibilidad; la temperatura recorta 1.6 dB; y combinados, el outage llega al 13 % a 6 m. Somos honestos con los límites: no tenemos mediciones reales, no modelamos reflexiones, dispersión de Mie ni interferencia entre símbolos, el ruido es gaussiano y varios parámetros son hipotéticos. El siguiente paso sería medir β y p_b en una planta y simular varias luminarias. Gracias.

---

## 4. Demo en vivo (3:40)

**Antes de entrar a la sala:**

1. Arranca la app (ver [guia_de_uso.md](guia_de_uso.md), sección 1) y ábrela en Chrome a pantalla completa (F11).
2. Pulsa **Presentar** y espera a que termine "Preparando el recorrido". Desde ese momento ningún paso tiene que esperar.
3. Deja el recorrido en el paso 1 y vuelve a las diapositivas.
4. **Plan B:** si la app falla, sigue con las figuras de las diapositivas 9 a 14. Dilo con calma: "la app reproduce estas mismas figuras".

Durante la demo solo usas las flechas del teclado (o el mando de presentaciones). Esc sale del recorrido.

| Tiempo | Paso | Qué se ve | Qué decir |
|---|---|---|---|
| 10:20 | 1 / 7 Referencia E0 | Escena 3D: LED, cono de luz, receptor, rayo | "Esta es la geometría de la diapositiva 4, en vivo." |
| 10:45 | 2 / 7 Enlace limpio | Vista lateral; indicadores en verde, SNR 43.2 dB | "Referencia: todo cumple, con 33 dB de margen." |
| 11:10 | 3 / 7 Polvo lognormal | β = 0.2, d = 7 m; BER 1.0·10⁻², outage 0.27, en rojo | "El enlace se cae uno de cada cuatro instantes." |
| 11:40 | 3 / 7 Polvo fijo | BER 7.2·10⁻⁵, outage 0, en verde | "Mismo polvo medio, y el modelo fijo dice que todo va bien. Son las fluctuaciones las que cortan el enlace: por eso usamos lognormal." |
| 12:10 | 4 / 7 Bloqueo | Obstáculo en la escena; outage 0.18, BER 0.09 | "La BER es la mitad de p_b por construcción; para el bloqueo hay que mirar el outage." |
| 12:40 | 5 / 7 Barrido E1 | Outage frente a β a 9 m; la BER cruza 10⁻³ en β ≈ 0.018 | "Esta es la curva de la diapositiva 9: muy poco polvo basta a 9 m." |
| 13:05 | 5 / 7 Región operativa | Mapa con la frontera blanca y el punto; distancia segura 5.9 m | "Esta es la región segura de la diapositiva 10." |
| 13:30 | 6 / 7 Wi-Fi y validación (opcional) | Aviso de limitaciones de Wi-Fi; 7 de 7 dentro del IC | Solo si sobra tiempo: ya están en las diapositivas. |
| 14:00 | Esc | Vuelta a las diapositivas | — |

**Por qué esta demo puntúa:** el enunciado pide "demostraciones de las simulaciones y los hallazgos". La demo enseña el hallazgo más original del proyecto (pasos 3 y 3 bis: el polvo fijo esconde los cortes) y conecta cada figura de las diapositivas con la simulación que la produce.

---

## 5. Versión de 10 minutos

| Diapositiva | Cambio | Ahorro |
|---|---|---|
| 7 Arquitectura | Una frase: "núcleo modular, 44 pruebas, la app usa el mismo código" | 0:25 |
| 12 Temperatura | Solo la cifra de −1.6 dB | 0:15 |
| 15 Wi-Fi | Solo la limitación: sin interferencia industrial ni multitrayecto | 0:15 |
| 16 Demo | Solo los pasos 1 a 3 | 2:10 |
| 17 y 18 | Solo las recomendaciones 1 y 2 y las conclusiones | 0:30 |

---

## 6. Cifras que debes saber de memoria

| Cifra | Qué es |
|---|---|
| 9.80 dB | Umbral γ_th: la SNR que da BER = 10⁻³ con OOK |
| 43.2 dB y 33.4 dB | SNR y margen de la referencia E0 (FOV 60°) |
| 39.5 dB | La misma referencia con FOV 90° |
| β ≈ 0.018 m⁻¹ | Polvo que basta para romper el enlace a 9 m |
| 9, 7, 5.5 a 6, 4.5 m | Alcance con β = 0, 0.1, 0.2 y 0.3 m⁻¹ |
| outage ≈ p_b; BER ≈ 0.5·p_b | Efecto del bloqueo |
| −1.6 dB | Efecto de pasar de 25 a 70 °C |
| 13.1 % | Outage de E6 combinado a 6 m |
| 7 de 7 | Puntos de la validación dentro del IC del 95 % |
| 0.82 W | Potencia real del LED a 25 °C ambiente (unión a 85 °C) |

---

## 7. Checklist del día

- [ ] Nombres, curso y fecha en la portada.
- [ ] Ensayo completo cronometrado al menos dos veces, anotando el tiempo en cada punto de control.
- [ ] App arrancada y recorrido preparado con **Presentar**, en el paso 1.
- [ ] Notas del orador visibles en la vista del presentador.
- [ ] Repartido quién responde cada tipo de pregunta (modelo, resultados, software).
- [ ] Repasada la sección 6 y el documento [modulos_y_calculos.md](modulos_y_calculos.md).
