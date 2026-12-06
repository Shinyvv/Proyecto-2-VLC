# Presentación: guion con tiempos y banco de preguntas

Material de apoyo para la presentación oral del Proyecto 2 (enlace VLC en nave industrial).
Las cifras salen de `results/data/*.csv` y de ejecuciones del simulador; si cambias un parámetro, vuelve a ejecutar `python run_all.py` y revisa los números.

- Presentación (19 diapositivas, con el guion en las notas del orador): https://claude.ai/artifact/Tcyg4w5NNQVGjagYn5YG8B
- Duración prevista: **15 minutos + preguntas** (11 min de diapositivas y 4 de demo en vivo). Hay una versión de 10 minutos más abajo.

---

## 1. Plan de tiempos (15 min)

| # | Diapositiva | Desde | Hasta | Dura | Quién* | Idea que debe quedar |
|---|---|---|---|---|---|---|
| 1 | Portada | 0:00 | 0:30 | 0:30 | A | Qué simulamos y con qué métricas |
| 2 | Motivación | 0:30 | 1:30 | 1:00 | A | VLC evita la EMI, pero sufre polvo, bloqueo y calor |
| 3 | Pregunta y métricas | 1:30 | 2:15 | 0:45 | A | BER = eficiencia; outage = confiabilidad; γ_th = 9.80 dB |
| 4 | Escenario | 2:15 | 3:00 | 0:45 | A | dz = 4 m, d de 4 a 9 m, FOV 60° vs 90° |
| 5 | Modelo físico | 3:00 | 4:15 | 1:15 | A | Cadena TX → canal → RX → decisión |
| 6 | Modelos del entorno | 4:15 | 5:00 | 0:45 | A | Lognormal, Bernoulli, térmico lineal |
| 7 | Arquitectura | 5:00 | 5:45 | 0:45 | B | Núcleo modular, YAML, 44 pruebas, app |
| 8 | E0 referencia | 5:45 | 6:15 | 0:30 | B | 43.2 dB, margen de 33.4 dB |
| 9 | E1 polvo | 6:15 | 7:00 | 0:45 | B | A 9 m basta β ≈ 0.02 m⁻¹ |
| 10 | E5 región segura | 7:00 | 7:45 | 0:45 | B | Tabla de alcance según β |
| 11 | E3 bloqueo | 7:45 | 8:15 | 0:30 | B | Outage ≈ p_b, la potencia no ayuda |
| 12 | E4 temperatura | 8:15 | 8:40 | 0:25 | B | −1.6 dB, factor secundario |
| 13 | E6 combinado | 8:40 | 9:20 | 0:40 | B | 13 % de outage combinado |
| 14 | Validación MC | 9:20 | 9:50 | 0:30 | A | 7 de 7 dentro del IC |
| 15 | Wi-Fi | 9:50 | 10:20 | 0:30 | A | Comparación parcial y sesgada a favor de Wi-Fi |
| 16 | Demo en vivo | 10:20 | 14:00 | 3:40 | A + B | La app reproduce todo lo anterior |
| 17 | Recomendaciones | 14:00 | 14:40 | 0:40 | B | Densificar, diversidad, FOV, calor |
| 18 | Conclusiones | 14:40 | 15:20 | 0:40 | B | Cuatro conclusiones y límites honestos |
| 19 | Preguntas | 15:20 | — | — | A + B | — |

\* A y B: reparto sugerido si son dos integrantes. A presenta problema y modelo; B presenta resultados; la demo la maneja uno mientras el otro narra.

**Puntos de control del reloj:** al terminar la diapositiva 6 deberías ir en **5:00**; al empezar la demo, en **10:20**. Si vas más de 30 s atrasado en el primer control, usa los recortes de abajo.

### Versión de 10 minutos

Quita la demo larga (deja 1:30 con los pasos 1, 2 y 3) y comprime:

| Diapositiva | Cambio | Ahorro |
|---|---|---|
| 7 Arquitectura | Una frase: «núcleo modular, 44 pruebas, la app usa el mismo código» | 0:25 |
| 12 Temperatura | Solo la cifra de −1.6 dB | 0:15 |
| 15 Wi-Fi | Solo la limitación (sin EMI ni multitrayecto) | 0:15 |
| 16 Demo | Pasos 1–3, sin barridos | 2:10 |
| 17 + 18 | Decir solo recomendaciones 1 y 2 y las conclusiones | 0:30 |

---

## 2. Guion completo

El texto también está en las notas del orador de cada diapositiva. No lo memorices palabra por palabra: memoriza **la idea y la cifra** de cada diapositiva (columna «Idea que debe quedar»).

**[0:00] Portada.** Buenos días. Somos [nombres]. Presentamos un simulador de un enlace de comunicación por luz visible, VLC, en una nave industrial. La pregunta: si usamos las luminarias del techo para transmitir datos, ¿qué tan bien funciona el enlace con polvo, con algo que corta la línea de vista y con calor? Lo medimos con la BER y la probabilidad de interrupción, y al final mostramos el simulador en vivo.

**[0:30] Motivación.** Las luminarias ya están en el techo, la luz no ocupa espectro de radio y no la afecta la interferencia electromagnética de motores y variadores. Pero la planta tiene tres problemas para la luz: el polvo atenúa la señal en el camino; un AGV, una grúa o una persona pueden cortar la línea de vista; y el LED emite menos cuando se calienta mientras el receptor suma ruido térmico.

**[1:30] Pregunta y métricas.** ¿Hasta qué distancia y con qué confiabilidad funciona un enlace OOK de 1 Mb/s cuando se suman los tres efectos? La BER promedio mide eficiencia, con objetivo 10⁻³. El outage mide confiabilidad: la fracción de casos en que la SNR cae bajo γ_th. Ese umbral es la SNR que da exactamente BER = 10⁻³ con OOK: 9.80 dB. Las dos métricas usan el mismo criterio.

**[2:15] Escenario.** Nave de 20 × 20 m, techo a 5 m, LED apuntando hacia abajo y receptor a 1 m mirando hacia arriba: 4 m de separación vertical. Al mover el receptor la distancia crece, d² = 4² + x², y estudiamos de 4 a 9 m. LED de 1 W óptico a 25 °C de unión, semiángulo 60°, orden Lambertiano 1; fotodiodo de 1 cm². Con FOV de 60° el receptor deja de ver el LED a partir de 8 m; por eso los experimentos que llegan a 9 m usan 90°, y siempre indicamos el FOV.

**[3:00] Modelo físico.** Cuatro bloques. Transmisor: la potencia del LED baja linealmente con su temperatura de unión. Canal: ganancia Lambertiana en línea de vista, multiplicada por e^(−βd) por el polvo (Beer-Lambert) y por b, que vale 0 si hay bloqueo. Receptor: ruido shot por la señal y la luz ambiental, y ruido térmico; SNR = (R·P_r)²/σ². Decisión: OOK con umbral a mitad de nivel, BER = Q(√SNR). Encima corre un Monte Carlo: para cada punto sorteamos 1000 a 2000 estados del entorno con semilla fija, así que todo es reproducible.

**[4:15] Entorno.** Polvo: β lognormal con σ_ln = 0.35 alrededor de su media. Bloqueo: Bernoulli con probabilidad p_b. Temperatura: T_j = T_a + 20 K/W · 3 W, el LED está 60 °C sobre el ambiente. ¿Por qué lognormal y no fijo? Con β fijo todas las realizaciones son iguales y el outage solo vale 0 o 1. La fluctuación da un outage gradual y permite hablar de probabilidad.

**[5:00] Arquitectura.** Python. El núcleo en `src/vlc` separa transmisor, canal, receptor y métricas; los fenómenos del entorno son procesos intercambiables. Cada experimento es un YAML que hereda de una base y `run_all.py` regenera todo. 44 pruebas automáticas. La app interactiva llama a las mismas funciones: no hay una segunda copia de la física.

**[5:45] E0.** Receptor bajo el LED, 4 m, sin perturbaciones: SNR de 43.2 dB contra un umbral de 9.8 dB, 33.4 dB de margen. Con FOV 90° la misma referencia baja a 39.5 dB, por menor ganancia del concentrador y más luz ambiental.

**[6:15] E1.** Receptor a 9 m y β creciente. La BER cruza 10⁻³ entre β = 0.01 y 0.02 m⁻¹. El outage pasa de 2.4 % a 46 % y luego a 87.5 % con β = 0.03. La transición es brusca porque el polvo actúa en forma exponencial con la distancia.

**[7:00] E5.** Mapa de distancia por polvo con la frontera de 10⁻³. En aire limpio llegamos a 9 m o más; con β = 0.1, a 7 m; con 0.2, a 5.5 m; con 0.3, a 4.5 m; desde 0.45, ni a 4 m. Es la regla de espaciamiento de luminarias según el polvo de cada zona.

**[7:45] E3.** Aire limpio a 4 m. El outage sigue la recta p_b: 10.3 % con p_b = 0.10 y 30.8 % con 0.30, con intervalos de Wilson y 2000 realizaciones. Subir la potencia no sirve: cuando algo tapa la luz no llega nada. La BER vale 0.5·p_b por construcción, así que para el bloqueo la métrica útil es el outage. La solución es diversidad espacial.

**[8:15] E4.** Entre 25 y 70 °C la SNR cae 1.6 dB, tanto en el caso base como cerca del límite. En el caso base la BER no cambia; a 6 m con β = 0.2 sube de 1.1·10⁻⁸ a 1.5·10⁻⁶, todavía bajo el umbral. La temperatura recorta margen pero sola no rompe el enlace.

**[8:40] E6.** A 6 m con β = 0.15, p_b = 0.10 y 65 °C. El polvo es el que más SNR se come (18.3 dB). El bloqueo domina la BER (0.05). Outage: polvo solo 1.7 %, bloqueo solo 10.1 %, temperatura sola 0; combinados, 13.1 %, más que cualquiera por separado.

**[9:20] Validación.** Un millón de bits por punto con ruido gaussiano, umbral y conteo de errores. En 7 de 7 puntos la curva Q(√SNR) cae dentro del intervalo de Wilson al 95 %, con entre 207 y 67 717 errores por punto. Esto valida el código del detector, no el canal real.

**[9:50] Wi-Fi.** Con el modelo de dos pendientes de R13, Wi-Fi tiene más de 60 dB de SNR en todo el rango y el polvo no lo afecta; VLC cumple hasta 9 m en aire limpio y cae a 6.5 m con β = 0.2 fijo. Pero el modelo RF no incluye EMI industrial ni multitrayecto: la comparación favorece a Wi-Fi. VLC es complementario, para zonas con mucha EMI y poco polvo.

**[10:20] Demo.** (Ver la sección 3.)

**[14:00] Recomendaciones.** Densificar luminarias en zonas con polvo (con β = 0.2 el alcance baja a 5.5–6.5 m). Diversidad espacial contra el bloqueo. FOV a la medida de la celda: 90° evita el corte a 8 m pero cuesta 3.7 dB. Disipar el calor del LED.

**[14:40] Conclusiones.** El polvo fija el alcance, el bloqueo fija la disponibilidad, la temperatura recorta 1.6 dB y, combinados, el outage llega a 13 % a 6 m. Limitaciones: sin mediciones reales, sin multitrayecto, Mie ni ISI, ruido gaussiano y parámetros hipotéticos. El siguiente paso sería medir β y p_b en una planta y simular varias luminarias. Gracias.

---

## 3. Guion de la demo (3:40)

**Preparación (antes de entrar a la sala):**
1. Desde `interfaz/`, `npm run demo` (o `python -m servidor` desde la raíz si la build ya está hecha) y abrir http://127.0.0.1:8000/ en Chrome a pantalla completa (F11).
2. Pulsar **Presentar** y esperar a que termine "Preparando el recorrido": a partir de ahí ningún paso espera.
3. Dejar el recorrido en el paso 1 y volver a las diapositivas.
4. Plan B: si la app falla, seguir con las figuras de las diapositivas 9 a 14.

Durante la demo solo se usan las flechas (o el mando de presentaciones). Esc sale del recorrido. Las cifras de la tabla son las que muestra la barra del recorrido.

| Tiempo | Paso del recorrido | Qué se ve (valores verificados) | Qué decir |
|---|---|---|---|
| 10:20 | 1 / 7 Referencia E0 | Escena 3D: LED, cono, receptor, rayo | «Esta es la geometría de la diapositiva 4, en vivo.» |
| 10:45 | 2 / 7 Enlace limpio | Vista lateral; KPI en verde, SNR 43.2 dB | «Referencia: todo cumple con 33 dB de margen.» |
| 11:10 | 3 / 7 Polvo lognormal | β = 0.2, d = 7 m; BER 1.0·10⁻², outage 0.27, en rojo | «El enlace se cae uno de cada cuatro instantes.» |
| 11:40 | 3 / 7 Polvo fijo | BER 7.2·10⁻⁵, outage 0, en verde, con la tarjeta "Con polvo fijo..." | «Mismo polvo promedio: el modelo fijo dice que todo está bien. Son las fluctuaciones las que cortan el enlace; por eso usamos lognormal.» |
| 12:10 | 4 / 7 Bloqueo | Obstáculo en la escena; outage 0.18, BER 0.09 | «La BER es la mitad de p_b por construcción; para el bloqueo hay que mirar el outage.» |
| 12:40 | 5 / 7 Barrido E1 | Outage frente a β a 9 m; la BER cruza 10⁻³ en β ≈ 0.018 | «Esta es la curva de la diapositiva 9: muy poco polvo basta a 9 m.» |
| 13:05 | 5 / 7 Región operativa | Mapa E5 con la frontera blanca y el punto; distancia segura 5.9 m | «Esta es la región segura de la diapositiva 10.» |
| 13:30 | 6 / 7 Wi-Fi y validación (opcional) | Aviso de limitaciones de Wi-Fi; 7 de 7 puntos dentro del IC | Solo si sobra tiempo: estos dos temas vienen en las diapositivas. |
| 14:00 | Esc y volver a la presentación | — | — |

---

## 4. Checklist del día

- [ ] Nombres, curso y fecha en la portada (reemplazar los corchetes).
- [ ] Ensayo completo cronometrado al menos dos veces; anotar el tiempo en cada punto de control.
- [ ] App lanzada (sección 3) y recorrido preparado con **Presentar**, en el paso 1.
- [ ] Notas del orador visibles en la vista del presentador.
- [ ] Repartir quién responde qué tipo de pregunta (modelo vs resultados vs software).
- [ ] Tener a mano estas cifras: 9.80 dB, 43.2 dB, 33.4 dB, β ≈ 0.02 a 9 m, tabla de E5, outage ≈ p_b, −1.6 dB, 13 %, 7 de 7.

---

## 5. Banco de preguntas para la ronda

Cada pregunta trae: nivel (★ básica, ★★ intermedia, ★★★ difícil), qué evalúa y los puntos que debe tener una respuesta de 7. Responde siempre con la estructura **dato → por qué → límite**, en menos de un minuto.

### A. Fundamentos

**A1 ★ ¿Cuál es la diferencia entre BER y probabilidad de interrupción?**
Evalúa: comprensión de las métricas.
Respuesta de 7: la BER promedio es la fracción media de bits con error (eficiencia); el outage es la fracción de realizaciones del entorno en que la SNR cae bajo γ_th (confiabilidad). Pueden contar historias distintas: con bloqueo, BER ≈ 0.5·p_b aunque el enlace funcione perfecto el resto del tiempo. Ambas usan el mismo umbral, porque γ_th es la SNR que da BER = 10⁻³.

**A2 ★★ ¿De dónde sale BER = Q(√SNR)?**
Evalúa: dominio de la deducción.
Respuesta de 7: OOK-NRZ con niveles ópticos 0 y 2P_t; corrientes 0 e I₁ = 2R·P_r. El umbral está en I₁/2 = R·P_r. Hay error si el ruido gaussiano supera R·P_r, con probabilidad Q(R·P_r/σ). Como SNR = (R·P_r)²/σ², queda Q(√SNR). Supone ruido gaussiano, bits equiprobables e igual varianza en ambos niveles.

**A3 ★★ ¿Por qué el umbral γ_th vale 9.80 dB?**
Respuesta de 7: se despeja Q(√γ) = 10⁻³; √γ = 3.09, γ = 9.55 en lineal, que son 9.80 dB.

**A4 ★ ¿Por qué OOK y no otra modulación?**
Respuesta de 7: es la más simple con intensidad modulada y detección directa, que es lo que permite un LED. A 1 Mb/s estamos muy por debajo del ancho de banda típico de un LED (~3 MHz según R10), así que no hay interferencia entre símbolos y no hace falta ecualizar. Con tasas mayores convendría PAM u OFDM óptico.

**A5 ★★ ¿Qué es el orden Lambertiano y por qué vale 1?**
Respuesta de 7: describe qué tan directivo es el LED: m = −ln 2 / ln(cos Φ½). Con un semiángulo de media potencia de 60°, cos 60° = 0.5 y m = 1. Mayor m concentra la luz en el eje.

### B. Modelo del entorno

**B1 ★★ ¿Por qué Beer-Lambert y no dispersión de Mie?**
Respuesta de 7: Beer-Lambert con un coeficiente de extinción efectivo β resume absorción más dispersión fuera del haz. En enlaces cortos a 1 Mb/s la componente dispersada que llega al receptor es pequeña (R4). Mie daría β a partir del tamaño de partícula; nosotros barremos β directamente. Limitación: ignoramos la luz dispersada que sí llega, lo que es algo pesimista.

**B2 ★★★ ¿Por qué lognormal? ¿Cómo eligieron σ_ln = 0.35?**
Respuesta de 7: la concentración de polvo es positiva y fluctúa de forma multiplicativa, y la lognormal es el modelo habitual para eso. Se ajusta μ = ln β − σ²/2 para que la media sea exactamente β. σ_ln = 0.35 es un **supuesto** (no medido) que da variaciones de alrededor de ±35 %. Con β fijo el outage es un escalón 0/1. Sería lo primero a calibrar con mediciones.

**B3 ★★ ¿Por qué con bloqueo la BER promedio es 0.5·p_b?**
Respuesta de 7: durante el bloqueo P_r = 0, la SNR es 0 y Q(0) = 0.5: el receptor adivina. En el resto la BER es despreciable a 4 m. El promedio es 0.5·p_b + (1 − p_b)·≈0. Por eso para el bloqueo la métrica útil es el outage.

**B4 ★★★ ¿Por qué el modelo de bloqueo es Bernoulli independiente? ¿Es realista?**
Respuesta de 7: es la forma más simple de representar «una fracción del tiempo está bloqueado». No modela duración ni correlación temporal (un AGV pasa durante segundos). Para el outage promedio da lo mismo, pero no sirve para estudiar la duración de los cortes; para eso haría falta un proceso de Markov o de renovación.

### C. Resultados

**C1 ★ ¿Qué alcance tiene el enlace con polvo moderado?**
Respuesta de 7: con β = 0.2 m⁻¹ y FOV 90°, 5.5 m con polvo lognormal (E5) y 6.5 m con polvo fijo (E2). En aire limpio, 9 m o más.

**C2 ★★★ ¿Por qué el alcance con β = 0.2 es 5.5 m en E5 y 6.5 m en E2?**
Respuesta de 7: E5 usa polvo lognormal y E2 fijo. Con fluctuaciones, algunas realizaciones tienen mucho más polvo que la media y la BER de esas realizaciones es enorme; como la BER es muy no lineal en la SNR, el promedio lo dominan los peores casos. La variabilidad cuesta alcance aunque la media sea la misma.

**C3 ★★ ¿Por qué el outage en E1 sube tan bruscamente?**
Respuesta de 7: la potencia cae como e^(−βd) y la SNR va con P_r², así que la pérdida en dB es 8.69·β·d. A 9 m, cada 0.01 de β quita 0.78 dB. Con poco margen (11.3 dB contra 9.8 dB de umbral), dos centésimas de β bastan para cruzar.

**C4 ★★ ¿Subir la potencia del LED resuelve los problemas?**
Respuesta de 7: contra el polvo y la distancia, sí ayuda: más P_r, más SNR. Contra el bloqueo, no: si la luz está tapada no llega nada, el outage sigue siendo p_b. Por eso recomendamos diversidad espacial.

**C5 ★★★ La temperatura baja la SNR 1.6 dB. ¿Es por el ruido térmico?**
Respuesta de 7: casi nada. El ruido shot por la luz ambiental es unas 195 veces mayor que el térmico, así que calentar el receptor apenas se nota. La caída viene de la potencia del LED: P_t pasa de 0.82 a 0.685 W (T_j de 85 a 130 °C) y como la SNR va con P_t², son −1.56 dB.

**C6 ★★ En E0 dicen que el LED emite 1 W. ¿Es así a 25 °C ambiente?**
Respuesta de 7: no exactamente: 1 W es a 25 °C **de unión**. A 25 °C ambiente la unión está a 85 °C y el LED emite 0.82 W. Está incluido en todos los resultados.

**C7 ★★ ¿Por qué FOV 90° baja la SNR de 43.2 a 39.5 dB?**
Respuesta de 7: dos efectos. La ganancia del concentrador n²/sin²(FOV) baja de 3.0 a 2.25, que en SNR (va con P_r²) son unos −2.5 dB. Y la luz ambiental escala con sin²(FOV): ×1.33, más ruido shot, cerca de −1.2 dB. En total, unos 3.7 dB.

**C8 ★★ ¿Por qué combinados el outage (13.1 %) es más que la suma de lo que aporta cada uno por separado?**
Respuesta de 7: no son independientes en dB. El calor y la distancia dejan menos margen, así que fluctuaciones de polvo que antes no cruzaban el umbral ahora sí. Además el bloqueo suma su 10 % encima. Si fueran independientes se esperaría cerca de 1 − (1 − 0.017)(1 − 0.101) ≈ 11.6 %; el exceso es la interacción.

### D. Validación y método

**D1 ★★ ¿Qué valida exactamente la simulación Monte Carlo?**
Respuesta de 7: que el código del detector OOK (bits, ruido, umbral, conteo) coincide con la fórmula Q(√SNR): 7 de 7 puntos dentro del intervalo de 95 %. No valida el modelo del canal, porque comparte los mismos supuestos (ruido gaussiano). Validar el canal exige mediciones.

**D2 ★★ ¿Por qué intervalos de Wilson y no el intervalo normal?**
Respuesta de 7: para proporciones cercanas a 0 o 1, o con pocos eventos, el intervalo normal (Wald) falla: con 0 errores da ancho cero. Wilson mantiene la cobertura del 95 % en esos casos, que son justo los que tenemos (outage 0 o BER baja).

**D3 ★★ ¿Cuántas realizaciones usaron y cómo lo decidieron?**
Respuesta de 7: 1000 a 2000 por punto. Con 2000 y un outage de 0.10, el intervalo de Wilson va de 0.090 a 0.117, suficiente para distinguir las curvas. Para BER muy bajas se usa la fórmula semianalítica; para validar, un millón de bits por punto.

**D4 ★ ¿Cómo garantizan que los resultados se pueden reproducir?**
Respuesta de 7: semilla fija y una subsemilla independiente por punto del barrido, configuración en YAML, `run_all.py` que regenera todos los CSV y figuras, y 44 pruebas automáticas.

### E. Comparación, alcance y trabajo futuro

**E1 ★★ ¿Es justa la comparación con Wi-Fi?**
Respuesta de 7: no del todo, y lo decimos: el modelo RF no incluye EMI industrial ni multitrayecto, justo los problemas de la radio en una planta. Favorece a Wi-Fi. La conclusión válida es que VLC es complementario y conviene donde hay mucha EMI y poco polvo.

**E2 ★★★ Su simulador, ¿demuestra que VLC sirve en una fábrica?**
Respuesta de 7: no. Muestra cómo responde el enlace a cada factor dentro de un modelo con supuestos explícitos, y da órdenes de magnitud y reglas de diseño. Para afirmar que sirve en una planta concreta hay que medir β, p_b y la luz ambiental allí.

**E3 ★★ ¿Qué agregarían para hacerlo más realista?**
Respuesta de 7: reflexiones en paredes (componente no LOS), varias luminarias y traspaso entre celdas, bloqueo con duración, ancho de banda del LED e interferencia entre símbolos, luz ambiental variable y β medido. La arquitectura lo permite: cada fenómeno es un proceso del entorno.

**E4 ★ ¿Qué aporta la app frente a los scripts?**
Respuesta de 7: permite explorar cualquier combinación de parámetros en vivo con BER, outage y SNR a la vez, ver la geometría en 3D, reproducir E1 a E6 y la región operativa, y validar el detector. Usa exactamente el mismo núcleo, así que no puede dar resultados distintos de los scripts.

---

## 6. Rúbrica de práctica (escala 1 a 7)

La uso para evaluarte cuando practiquemos. No es la rúbrica oficial del curso: si tienes la oficial, pásamela y la adapto.

**Exposición completa**

| Criterio | Peso | 7 | 4 | 1 |
|---|---|---|---|---|
| Dominio técnico | 30 % | Explica el modelo sin leer, con fórmulas correctas | Correcto pero leído o con imprecisiones | Errores conceptuales |
| Uso de evidencia | 20 % | Cada afirmación con su cifra y su FOV | Cifras sueltas o redondeadas sin contexto | Afirmaciones sin datos |
| Estructura y claridad | 20 % | Idea principal por diapositiva, transiciones claras | Se entiende pero salta de tema | Desordenado |
| Limitaciones y honestidad | 10 % | Dice los límites sin que se los pidan | Los menciona solo si le preguntan | Sobrevende los resultados |
| Tiempo | 10 % | ±30 s del plan en cada punto de control | Atraso de 1 a 2 min | Se pasa o recorta resultados |
| Demo | 10 % | Fluida, explica qué se ve | Funciona pero sin narrar | Falla sin plan B |

**Cada respuesta de la ronda de preguntas** se evalúa de 1 a 7 según:
1. **Exactitud** (lo más importante): ¿es correcta y coincide con las cifras del proyecto?
2. **Estructura**: dato → por qué → límite.
3. **Concisión**: idealmente de 30 a 60 segundos de habla.
4. **Honestidad**: reconoce lo que no se modeló en vez de inventar.

Una respuesta de 7 tiene los cuatro. Si falta el dato principal o hay un error técnico, la nota no pasa de 4.

---

## 7. Cómo practicar conmigo por micrófono

1. Escribe o di **«empecemos la ronda de preguntas»**, y opcionalmente el nivel (★, ★★ o ★★★) o el bloque (A a E).
2. Te hago **una pregunta a la vez** y espero tu respuesta hablada.
3. Después de cada respuesta te doy: nota de 1 a 7, qué estuvo bien, qué faltó y una versión de 7 en dos o tres frases.
4. Al final: nota promedio, tus dos puntos débiles y qué diapositivas repasar.

También puedo evaluar **la exposición completa**: di «voy a presentar» y habla diapositiva por diapositiva; te comento contenido, claridad y cifras. Como solo recibo el texto de lo que dices, **no puedo medir tu tiempo**: cronométrate tú y dime cuánto tardaste en cada punto de control.
