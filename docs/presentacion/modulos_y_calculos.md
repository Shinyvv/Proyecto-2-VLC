# Módulos y cálculos: qué es cada cosa y cómo defenderla

Este documento explica, en lenguaje sencillo, cada parte del simulador y cada cálculo. Está pensado para responder preguntas del tribunal con seguridad.

Cada cálculo sigue el mismo esquema:

- **Qué es:** la idea, sin fórmulas.
- **Fórmula:** la ecuación exacta del código.
- **Valores:** los que usamos y de dónde salen.
- **Cómo defenderlo:** qué decir si te lo preguntan.

Las referencias R1 a R16 están en `docs/references.md`; los supuestos, en `docs/assumptions.md`.

---

## 1. La idea general en 30 segundos

Un LED del techo transmite bits encendiéndose (1) y apagándose (0) un millón de veces por segundo. Un fotodiodo los recibe. Por el camino:

1. la luz se reparte en el espacio y llega muy poca (geometría);
2. el polvo absorbe otra parte (Beer-Lambert);
3. a veces algo tapa la luz por completo (bloqueo);
4. el calor hace que el LED brille menos (temperatura);
5. el receptor añade ruido.

Con la señal y el ruido calculamos la SNR, y con la SNR la probabilidad de equivocarse en un bit (BER). Como el polvo y el bloqueo son aleatorios, repetimos el cálculo 1000 o 2000 veces con sorteos distintos (Monte Carlo) y medimos la BER media y el porcentaje de veces en que el enlace no llega al mínimo (outage).

```
Transmisor -> Canal -> Receptor -> Decisión -> Métricas
 (LED, T)   (geom., polvo, bloqueo)  (ruido)   (OOK)   (BER, outage)
                 ^ entorno sorteado en cada realización (Monte Carlo)
```

---

## 2. Mapa de los módulos del código

| Módulo | Qué hace, en una frase |
|---|---|
| `config/base.yaml` | Todos los parámetros del escenario base: geometría, LED, receptor, entorno, simulación y Wi-Fi |
| `config/experiments/e0..e6.yaml` | Cada experimento: hereda de la base y cambia solo lo suyo (por ejemplo, E1 barre β a 9 m) |
| `src/vlc/config.py` | Lee los YAML, aplica la herencia y valida que los valores tengan sentido |
| `src/vlc/transmitter.py` | El LED: orden Lambertiano, potencia según la temperatura y modulación OOK |
| `src/vlc/channel.py` | El camino de la luz: ganancia de línea de vista, concentrador, polvo y bloqueo |
| `src/vlc/receiver.py` | El fotodiodo: ruido shot, ruido térmico, SNR y detector OOK |
| `src/vlc/metrics.py` | Las métricas: función Q, BER, umbral γ_th, outage, intervalo de Wilson y BER por Monte Carlo |
| `src/vlc/environment/` | Los fenómenos aleatorios, cada uno en su fichero: polvo (`dust.py`), bloqueo (`blockage.py`) y temperatura (`temperature.py`) |
| `src/vlc/simulation.py` | El motor: para cada punto sortea el entorno N veces, calcula todo y resume; también ejecuta los barridos |
| `src/vlc/comparison.py` | El modelo de Wi-Fi de 5 GHz para la comparación |
| `src/vlc/visualization.py` | Las figuras estáticas del informe |
| `run_all.py` | Ejecuta todos los experimentos y escribe `results/data/*.csv` y `results/figures/` |
| `app/core/` | Lógica intermedia sin interfaz: parámetros, escenarios de partida y geometría para la escena |
| `servidor/` | La API web (FastAPI): recibe los parámetros de la interfaz, llama al motor y devuelve resultados |
| `interfaz/` | La web que ves: React, escena 3D y gráficos. No calcula física; solo dibuja y pregunta a la API |
| `precalcular_interfaz.py` | Precalcula los experimentos para que abran al instante (`results/interfaz/`) |
| `tests/` | Pruebas automáticas: las 44 originales del motor y las de la API |

**Frase para defenderlo:** "Toda la física está en `src/vlc`. La app, los scripts y las pruebas llaman a esas mismas funciones, así que es imposible que la app y el informe den números distintos."

**Por qué modular:** cada fenómeno del entorno es un "proceso" con la misma interfaz (un método `sample`). Añadir uno nuevo, por ejemplo humo o vibraciones, es añadir un fichero sin tocar el resto.

---

## 3. Escenario y geometría

**Qué es:** dónde están el LED y el receptor.

**Valores (`config/base.yaml`):**

- Nave de 20 × 20 m, techo a 5 m.
- LED en el techo, apuntando hacia abajo.
- Receptor a 1 m del suelo, mirando hacia arriba. La separación vertical es dz = 4 m.

**Fórmula:** al desplazar el receptor una distancia horizontal x,

```
d = √(dz² + x²) = √(4² + x²)
```

Como el LED mira hacia abajo y el receptor hacia arriba, el ángulo de salida φ y el de llegada ψ son iguales: cos φ = cos ψ = dz / d.

**Cómo defenderlo:**

- Es la disposición típica de VLC en interiores (R1, Komine y Nakagawa).
- Estudiamos d de 4 a 9 m porque 4 m es lo mínimo (justo debajo) y a 9 m el enlace ya está al límite en aire limpio.

---

## 4. Transmisor (`transmitter.py`)

### 4.1 Orden Lambertiano m

**Qué es:** cuánto concentra el LED la luz hacia abajo. Un número alto significa un haz estrecho.

**Fórmula:**

```
m = −ln 2 / ln(cos Φ½)
```

Φ½ es el semiángulo de media potencia: el ángulo al que el LED da la mitad de luz que en el eje.

**Valores:** Φ½ = 60°, cos 60° = 0.5, así que m = −ln 2 / ln 0.5 = **1**. Es un LED muy abierto, típico de iluminación.

**Cómo defenderlo:** es el modelo estándar de radiación de un LED (R1). Con m = 1 la luz cubre bien la nave, que es lo que quiere una luminaria.

### 4.2 Potencia del LED según la temperatura

**Qué es:** un LED caliente emite menos luz.

**Fórmulas:**

```
T_j = T_a + R_th · P_disip
P_t(T_j) = P_t,25 · [1 − k_T · (T_j − 25)]
```

**Valores:**

| Símbolo | Valor | Qué es |
|---|---|---|
| T_a | 25 °C (base) | Temperatura ambiente |
| R_th | 20 K/W | Resistencia térmica unión-ambiente |
| P_disip | 3 W | Potencia que se convierte en calor |
| T_j | 25 + 20 · 3 = **85 °C** | Temperatura de la unión |
| P_t,25 | 1 W | Potencia óptica a 25 °C de unión |
| k_T | 0.003 /K | Pérdida relativa por grado (R9, R14) |

**Ejemplo:**

- A 25 °C ambiente: P_t = 1 · [1 − 0.003 · 60] = **0.82 W**.
- A 70 °C ambiente: T_j = 130 °C y P_t = 1 · [1 − 0.003 · 105] = **0.685 W**.

**Cómo defenderlo:**

- "El 1 W del LED es a 25 °C de unión, no de ambiente. En funcionamiento real el LED se calienta 60 °C y da 0.82 W. Eso está incluido en todos los resultados."
- La relación lineal es la aproximación habitual en el rango de trabajo (R9, R14).

### 4.3 Modulación OOK-NRZ

**Qué es:** On-Off Keying. Un 1 es luz fuerte y un 0, luz apagada. NRZ significa que el nivel se mantiene durante todo el bit.

**Fórmula:** los niveles son 0 y 2·P_t. Así la potencia media es P_t, que es lo que se percibe como iluminación.

**Valores:** 1 Mb/s, con un ancho de banda de ruido B = 1 MHz.

**Cómo defenderlo:**

- Es la modulación más simple compatible con un LED, que solo puede variar su intensidad (modulación de intensidad con detección directa).
- A 1 Mb/s estamos muy por debajo del ancho de banda de un LED típico, de unos 3 MHz (R10). Por eso no hay interferencia entre símbolos y no hace falta ecualizar.
- Para tasas mayores habría que usar PAM u OFDM óptico.

---

## 5. Canal (`channel.py`)

### 5.1 Ganancia de línea de vista H0

**Qué es:** qué fracción de la luz emitida cae sobre el fotodiodo, solo por la geometría.

**Fórmula (R1):**

```
H0 = (m + 1) · A / (2π d²) · cos^m(φ) · T_s · g(ψ) · cos(ψ)    si ψ ≤ FOV
H0 = 0                                                          si ψ > FOV
```

| Término | Qué significa |
|---|---|
| (m + 1) / (2π) | Normaliza el patrón Lambertiano para que la luz total sea la emitida |
| A / d² | El área del fotodiodo vista desde el LED: la luz se reparte sobre una esfera, de ahí 1/d² |
| cos^m(φ) | El LED da menos luz cuanto más oblicuo sale el rayo |
| cos(ψ) | El fotodiodo "ve" menos área cuanto más oblicua llega la luz |
| T_s | Transmitancia del filtro óptico (1 en la base) |
| g(ψ) | Ganancia del concentrador (5.2) |
| ψ ≤ FOV | Fuera de su campo de visión, el receptor no recibe nada |

**Valores:** A = 1 cm² = 10⁻⁴ m².

**Ejemplo E0** (d = 4 m, φ = ψ = 0): (1 + 1) · 10⁻⁴ / (2π · 16) = 1.99·10⁻⁶, es decir, **−57.0 dB**. Sin el concentrador llegaría una parte entre 500 000.

**Cómo defenderlo:** es el modelo estándar de VLC con línea de vista (R1, Kahn y Barry R2). Ignora las reflexiones en paredes, que en una nave grande y oscura aportan poco frente al camino directo. Es una limitación declarada.

### 5.2 Concentrador óptico g(ψ)

**Qué es:** una lente sobre el fotodiodo que junta más luz, a cambio de un campo de visión menor.

**Fórmula:**

```
g = n² / sin²(FOV)    si ψ ≤ FOV
```

**Valores:** índice de refracción n = 1.5.

- Con FOV 60°: g = 2.25 / 0.75 = **3.0** (+4.77 dB).
- Con FOV 90°: g = 2.25 / 1 = **2.25** (+3.52 dB).

**Cómo defenderlo:** es el concentrador ideal no formador de imagen (R1, R13). Un FOV más estrecho concentra más, pero el receptor deja de ver el LED antes. Es un compromiso de diseño (recomendación 3).

### 5.3 Polvo: Beer-Lambert

**Qué es:** el polvo absorbe y desvía luz, y la pérdida crece de forma exponencial con el camino recorrido.

**Fórmula:**

```
factor de polvo = e^(−β · d)
```

β es el coeficiente de extinción, en m⁻¹: cuánto polvo hay.

**Valores:** β de 0 (limpio) a 0.5 m⁻¹ (mucho polvo). El valor moderado de referencia es 0.2 m⁻¹ (R3 a R5, minería).

**Ejemplo:** a 7 m con β = 0.2, e^(−1.4) = 0.25. Llega solo la cuarta parte de la luz: −6.1 dB en potencia y −12.2 dB en SNR.

**Regla útil:** como la SNR va con el cuadrado de la potencia recibida, el polvo quita **8.69 · β · d** dB de SNR. A 9 m, cada centésima de β quita 0.78 dB.

**Cómo defenderlo:**

- Beer-Lambert con un β efectivo resume absorción y dispersión fuera del haz.
- La dispersión de Mie daría β a partir del tamaño de las partículas; nosotros barremos β directamente, que es más general.
- Limitación: ignoramos la luz dispersada que sí llega al receptor, lo que nos hace algo pesimistas.

### 5.4 Bloqueo

**Qué es:** si algo se interpone (un AGV, una persona), no llega luz.

**Fórmula:** b = 0 si hay bloqueo y b = 1 si no.

### 5.5 Canal total y potencia recibida

```
H = H0 · e^(−β d) · b
P_r = P_t · H
```

**Ejemplo E0:** P_r = 0.82 W · 5.97·10⁻⁶ = **4.89 µW**, es decir, −23.1 dBm. El desglose es:

| Concepto | dB |
|---|---|
| LED a 25 °C de unión (1 W) | +30.0 dBm |
| Calor del LED | −0.86 |
| Geometría | −57.0 |
| Concentrador (FOV 60°) | +4.77 |
| Potencia recibida | **−23.1 dBm** |

Es el gráfico **Pérdidas** de Explorar.

---

## 6. Receptor (`receiver.py`)

### 6.1 De luz a corriente

```
I = R · P_r
```

R = 0.53 A/W es la responsividad del fotodiodo de silicio (R13). En E0: I = 0.53 · 4.89 µW = 2.59 µA.

### 6.2 Ruido shot

**Qué es:** la luz llega en fotones discretos, y eso produce un "granizado" aleatorio en la corriente. Lo causan tanto la señal como la luz ambiental.

**Fórmula (R2):**

```
σ²_shot = 2 q (R · P_r + I_bg) · B
```

- q = 1.602·10⁻¹⁹ C, la carga del electrón.
- B = 1 MHz, el ancho de banda.
- I_bg es la corriente de la luz ambiental. Vale 1 mA con FOV de 60° y crece con el FOV:

  ```
  I_bg(FOV) = I_bg,ref · (sin FOV / sin 60°)²
  ```

  Con FOV de 90°, I_bg se multiplica por 1.33.

### 6.3 Ruido térmico

**Qué es:** los electrones de la resistencia del amplificador se agitan con el calor y generan ruido.

**Fórmula:**

```
σ²_th = 4 k T B / R_f
```

- k es la constante de Boltzmann.
- T es la temperatura ambiente en kelvin.
- R_f = 10 kΩ es la resistencia de realimentación.

### 6.4 Cuál domina

En E0:

- shot: 3.2·10⁻¹⁶ A²;
- térmico: 1.6·10⁻¹⁸ A².

El shot es unas **195 veces mayor**. La luz ambiental (1 mA) es mucho mayor que la señal (2.6 µA), así que el ruido lo pone el ambiente, no la señal.

**Consecuencia para defender:** calentar el receptor apenas cambia nada. La caída de 1.6 dB con la temperatura viene del LED, no del ruido térmico. Es el gráfico **Ruido** de Explorar.

### 6.5 SNR

**Qué es:** cuántas veces más fuerte es la señal que el ruido.

```
SNR = (R · P_r)² / (σ²_shot + σ²_th)
SNR_dB = 10 · log10(SNR)
```

**Ejemplo E0:** (2.59·10⁻⁶)² / 3.22·10⁻¹⁶ = 20 800, que son **43.2 dB**.

**Ojo:** la SNR va con el **cuadrado** de la potencia recibida. Por eso cada dB que se pierde en el canal cuesta 2 dB de SNR.

### 6.6 Detector OOK

Compara la corriente con un umbral a mitad de camino entre los dos niveles. Con niveles 0 y 2·R·P_r, el umbral está en R·P_r. Si la corriente supera el umbral, decide 1; si no, 0.

---

## 7. Métricas (`metrics.py`)

### 7.1 BER analítica

**Qué es:** la probabilidad de que un bit llegue mal.

**Fórmula:**

```
BER = Q(√SNR),    con Q(x) = 0.5 · erfc(x / √2)
```

**De dónde sale (para la pregunta difícil):**

1. Los niveles de corriente son 0 e I₁ = 2·R·P_r, y el umbral está en R·P_r.
2. Hay error si el ruido gaussiano empuja la corriente al otro lado del umbral, es decir, si el ruido supera R·P_r.
3. La probabilidad de que un ruido gaussiano de desviación σ supere R·P_r es Q(R·P_r / σ).
4. Como SNR = (R·P_r)² / σ², queda Q(√SNR).

Supuestos: ruido gaussiano, bits equiprobables y la misma varianza en los dos niveles.

**Valores de referencia:**

| SNR | BER |
|---|---|
| 9.8 dB | 10⁻³ |
| 13 dB | ~10⁻⁶ |
| 43 dB | prácticamente 0 |

### 7.2 Umbral γ_th = 9.80 dB

**Qué es:** la SNR mínima para cumplir el objetivo BER = 10⁻³.

**Cálculo:**

1. Se despeja Q(√γ) = 10⁻³.
2. √γ = 3.09, así que γ = 9.55 en lineal, que son **9.80 dB**.

**Margen:** SNR − γ_th, en dB. En E0, 43.2 − 9.8 = **33.4 dB**. En la app es el **margen nominal**, calculado sin bloqueo.

### 7.3 BER media

Es la media de las BER de las N realizaciones del entorno. Mide **eficiencia**: cuántos bits salen mal en promedio.

**Detalle importante:** con bloqueo, durante el bloqueo la SNR es 0 y Q(0) = 0.5, porque el receptor adivina. Así:

```
BER media ≈ 0.5 · p_b + (1 − p_b) · (casi 0) ≈ 0.5 · p_b
```

Con p_b = 0.2, la BER media vale 0.09 ≈ 0.1. Por eso, para el bloqueo, la métrica útil es el outage: la BER media mezcla instantes perfectos con instantes perdidos.

### 7.4 Probabilidad de interrupción (outage)

**Qué es:** la fracción del tiempo en que el enlace no llega al mínimo. Mide **confiabilidad**.

**Fórmula:**

```
P_out = (número de realizaciones con SNR < γ_th) / N
```

**Por qué dos métricas:**

- La BER media dice cuántos bits salen mal en promedio.
- El outage dice cuánto tiempo está el enlace inservible.

Un enlace puede tener una BER media aceptable y, aun así, estar caído el 10 % del tiempo. El enunciado pide hasta dos métricas, y estas dos son complementarias y usan el mismo umbral.

### 7.5 Intervalo de confianza de Wilson (95 %)

**Qué es:** como el outage sale de N sorteos, tiene incertidumbre. El intervalo dice entre qué valores está el verdadero con un 95 % de confianza.

**Fórmula**, con p̂ = k/N y z = 1.96:

```
centro = (p̂ + z²/2N) / (1 + z²/N)
radio  = z · √(p̂(1 − p̂)/N + z²/4N²) / (1 + z²/N)
```

**Por qué Wilson y no el intervalo normal (Wald):**

- Con 0 eventos, Wald da un intervalo de ancho cero, que es falso.
- Wilson mantiene el 95 % real cerca de 0 y de 1, que es justo donde estamos: outages de 0 y BER muy bajas.

**Ejemplo:** con 2000 realizaciones y outage 0.103, el intervalo va de 0.090 a 0.117.

### 7.6 BER por Monte Carlo (validación)

**Qué es:** en lugar de la fórmula, simular bit a bit:

1. Generar bits al azar.
2. Modularlos en OOK.
3. Sumar ruido gaussiano.
4. Aplicar el umbral.
5. Contar los errores.

**Para qué:** comprobar que la fórmula Q(√SNR) y el código coinciden. Con un millón de bits por punto, en **7 de 7** puntos la curva teórica cae dentro del intervalo de Wilson. Los puntos tienen entre 207 y 67 717 errores.

**Cómo defenderlo:** "Esto valida que el detector y la fórmula están bien implementados. No valida el canal real, porque comparte los mismos supuestos; para eso harían falta mediciones."

---

## 8. Entorno (`src/vlc/environment/`)

En cada realización se sortean tres cosas.

### 8.1 Polvo (`dust.py`)

Tres modelos:

| Modelo | Qué hace | Cuándo usarlo |
|---|---|---|
| **fijo** | β siempre igual | Para ver el caso medio y para el alcance de E2 |
| **lognormal** | β fluctúa al azar alrededor de su media, siempre positivo | El realista: el que usan E1, E5 y E6 |
| **Beta** | β entre 0 y un máximo (1.5 m⁻¹), con forma α = 2, 5 | Alternativa acotada |

**Lognormal en detalle:**

```
β = e^X,    X ~ Normal(μ, σ_ln²),    μ = ln(β_medio) − σ_ln²/2
```

- El término −σ²/2 hace que la **media** de β sea exactamente β_medio. Así, fijo y lognormal se comparan con el mismo polvo promedio.
- σ_ln = 0.35 da variaciones de alrededor de ±35 %.

**Cómo defenderlo:**

- "La concentración de polvo es positiva y fluctúa de forma multiplicativa (ráfagas). La lognormal es el modelo habitual para eso."
- "σ_ln = 0.35 es un supuesto, no una medición, y es lo primero que calibraríamos en una planta."
- **El hallazgo clave:** con β = 0.2 a 7 m, el modelo fijo da BER 7.2·10⁻⁵ y outage 0, así que todo parece ir bien. El lognormal, con la **misma media**, da BER 1.0·10⁻² y outage 0.27: el enlace se cae uno de cada cuatro instantes. La BER es muy no lineal: los pocos instantes con mucho polvo dominan el promedio. **El modelo fijo esconde los cortes.**

### 8.2 Bloqueo (`blockage.py`)

```
bloqueado ~ Bernoulli(p_b)
```

Es una moneda cargada: en cada realización hay bloqueo con probabilidad p_b.

**Resultado:** outage ≈ p_b. Con p_b = 0.10, el outage es 10.3 %; con 0.30, 30.8 % (E3).

**Cómo defenderlo:**

- Es la forma más simple de decir "una fracción del tiempo está tapado".
- **Limitación:** no modela cuánto dura cada bloqueo ni su correlación en el tiempo (un AGV pasa durante segundos). Para el outage medio da igual, pero no sirve para estudiar la duración de los cortes. Para eso haría falta un proceso de Markov.

### 8.3 Temperatura (`temperature.py`)

Calcula T_j = T_a + R_th · P_disip (sección 4.2). Es determinista: no se sortea. La temperatura ambiente entra también en el ruido térmico.

---

## 9. El motor Monte Carlo (`simulation.py`)

**Qué hace `run_point`**, para un punto de parámetros:

1. Repite N veces (1000 en la base y 2000 en E1, E3 y E6):
   1. sortea β, el bloqueo y T_j;
   2. calcula el canal H y P_r;
   3. calcula la SNR;
   4. calcula la BER.
2. Resume:
   - BER media;
   - SNR media;
   - outage con su intervalo de Wilson;
   - potencia recibida media;
   - fracción bloqueada.

**Barridos:** para cada combinación de valores (por ejemplo, 11 β × 11 d en E5) ejecuta `run_point` con una subsemilla propia, derivada de la semilla 42. Así cada punto es reproducible por separado.

**Reproducibilidad:**

- semilla fija (42);
- configuración en YAML;
- `run_all.py` regenera todo;
- cada fila del CSV guarda la semilla.

**Por qué Monte Carlo:** el polvo y el bloqueo son aleatorios. Una sola cuenta con valores medios no da la probabilidad de interrupción ni ve el efecto de las fluctuaciones (sección 8.1).

---

## 10. Wi-Fi de 5 GHz (`comparison.py`)

**Qué es:** el mismo escenario con un enlace de radio, para cumplir el "si es posible, una comparación" del enunciado.

**Modelo (R13, R16):**

- **Pérdida en espacio libre:**

  ```
  FSPL = 20 log10(d) + 20 log10(f) − 147.55
  ```

- **Dos pendientes:** hasta 5 m, espacio libre; desde 5 m, la pérdida crece con exponente 3.5 (35 dB por década) en lugar de 2.
- **Potencia:** 20 dBm.
- **Ruido:** −174 dBm/Hz + 10 log10(1 MHz) = −114 dBm.
- **Shadowing:** gaussiano de 4 dB.
- **Bloqueo:** con la misma p_b, resta 15 dB. La radio atraviesa parcialmente los obstáculos, la luz no.
- **Modulación BPSK:** BER = Q(√(2·SNR)). Su umbral para 10⁻³ es 6.8 dB.
- **El polvo no afecta** a la radio.

**Ejemplo a 4 m:** pérdida de 58.5 dB y SNR de 20 − 58.5 + 114 = **75.6 dB**.

**Cómo defenderlo (muy importante):**

- "El modelo de radio **no incluye** la interferencia electromagnética de motores y variadores ni el multitrayecto en estructuras metálicas, que son justo los problemas de la radio en una planta. La comparación favorece a Wi-Fi."
- "La conclusión válida es que VLC es **complementario**: conviene en zonas con mucha interferencia y poco polvo, y además no ocupa espectro (R11)."
- No digas que Wi-Fi "gana": di que en este modelo simplificado tiene más alcance.

---

## 11. Los experimentos, uno por uno

| Exp. | Qué cambia | Fijo | Resultado clave | Qué demuestra |
|---|---|---|---|---|
| **E0** | Nada (referencia) | d = 4 m, limpio, 25 °C, FOV 60° | SNR 43.2 dB, margen 33.4 dB; con FOV 90°, 39.5 dB | En condiciones ideales el enlace sobra |
| **E1** | β de 0 a 0.25 (lognormal) | d = 9 m, FOV 90° | BER = 10⁻³ en β ≈ 0.018; outage de 2.3 % a 87.5 % entre β = 0.01 y 0.03 | Al límite, muy poco polvo basta: el efecto es exponencial |
| **E2** | d de 4 a 9 m, con β = 0 y 0.2 (fijo) | FOV 90° | Limpio: llega a 9 m; con β = 0.2, unos 6.5 m | El polvo recorta el alcance |
| **E3** | p_b de 0 a 0.3 | d = 4 m, limpio | Outage ≈ p_b (10.3 % con 0.10); BER ≈ 0.5·p_b | Al bloqueo no le afecta la potencia: hace falta diversidad |
| **E4** | T_a de 25 a 70 °C | d = 4 m | −1.6 dB de SNR; a 6 m con β = 0.2, la BER pasa de 1.1·10⁻⁸ a 1.5·10⁻⁶ | La temperatura es secundaria |
| **E5** | Malla β (0 a 0.5) × d (4 a 9 m), lognormal | FOV 90° | Frontera de 10⁻³: con β = 0.2, unos 5.5 a 6 m (5.9 m interpolado) | Regla de espaciamiento de luminarias |
| **E6** | Todo junto: β = 0.15, p_b = 0.10, 65 °C | d = 6 m, FOV 90° | Polvo 1.7 %, bloqueo 10.1 %, calor 0 %; **combinados 13.1 %** | Los factores interactúan: más que cada uno por separado |
| **Wi-Fi** | Distancia, con y sin polvo | Modelo de R13 | Más de 60 dB de SNR en todo el rango | Comparación parcial (sección 10) |

**Por qué E6 da más que la suma:** el calor y la distancia dejan menos margen, así que fluctuaciones de polvo que antes no cruzaban el umbral ahora sí. Si fueran independientes, se esperaría 1 − (1 − 0.017)(1 − 0.101) ≈ 11.6 %. El exceso hasta 13.1 % es la interacción.

**Por qué el alcance con β = 0.2 es 5.5 a 6 m en E5 y 6.5 m en E2:** E5 usa polvo lognormal y E2, fijo. La variabilidad cuesta alcance aunque el polvo medio sea el mismo.

**Por qué FOV 90° baja la SNR de 43.2 a 39.5 dB:**

- El concentrador pasa de 3.0 a 2.25, unos −2.5 dB de SNR.
- La luz ambiental crece ×1.33, unos −1.2 dB.
- En total, −3.7 dB.

---

## 12. Las cinco recomendaciones y su respaldo

| # | Recomendación | Respaldo numérico |
|---|---|---|
| 1 | Densificar luminarias en zonas con polvo: espaciamiento horizontal de 5 a 6 m o menos | Con β = 0.2 el alcance baja de 9 m a unos 6 m (E1, E2, E5) |
| 2 | Diversidad espacial contra el bloqueo, en vez de más potencia | El outage sigue a p_b aunque P_t pase de 1 a 5 W (E3) |
| 3 | FOV a la medida de la celda, con filtro óptico | FOV 90° evita el corte a 8 m pero cuesta 3.7 dB (E0 a E2) |
| 4 | Gestión térmica del LED | −1.6 dB de 25 a 70 °C; importa en zonas al límite (E4) |
| 5 | Mantenimiento preventivo de las ópticas | La suciedad en la lente actúa como más β: a 9 m, β = 0.02 ya rompe el enlace |

En la app, cada una tiene **Ver en Explorar** para enseñar el antes y el después.

---

## 13. Limitaciones que debes decir antes de que te las pregunten

1. **Sin mediciones reales:** β, σ_ln, p_b e I_bg son supuestos razonables, no medidos.
2. **Solo línea de vista:** sin reflexiones en paredes ni varias luminarias.
3. **Polvo simplificado:** Beer-Lambert con β efectivo, sin Mie ni luz dispersada útil.
4. **Bloqueo sin memoria:** no modela la duración de los cortes.
5. **Ruido gaussiano** y sin interferencia entre símbolos (válido a 1 Mb/s).
6. **Wi-Fi sin interferencia industrial ni multitrayecto:** la comparación es parcial.

**Frase de cierre para cualquier pregunta sobre realismo:** "El simulador no demuestra que VLC funcione en una planta concreta. Muestra cómo responde el enlace a cada factor, con supuestos explícitos, y da órdenes de magnitud y reglas de diseño. Para una planta concreta, el siguiente paso es medir β y p_b allí."

---

## 14. Estructura para responder cualquier pregunta

**Dato → por qué → límite**, en menos de un minuto.

> Ejemplo: "¿Por qué la temperatura afecta tan poco?"
> **Dato:** de 25 a 70 °C la SNR baja 1.6 dB.
> **Por qué:** casi todo es el LED, que pasa de 0.82 a 0.685 W; el ruido térmico es 195 veces menor que el shot, así que calentar el receptor apenas cuenta.
> **Límite:** suponemos una relación lineal y una R_th fija; con una mala disipación, la caída sería mayor.

Para más preguntas con respuestas modelo, ver [guion_y_preguntas.md](guion_y_preguntas.md), sección 5.
