# Guía de uso de la app, en palabras simples

Esta guía explica cómo usar el "Simulador de Enlace VLC Industrial" sin saber programar. Cada sección dice qué hay en pantalla, qué tocar y qué significa lo que aparece.

**La idea en una frase:** una luz del techo (el LED) envía datos parpadeando muy rápido, y un sensor (el receptor) los lee. La app te deja mover el sensor, añadir polvo, obstáculos y calor, y ver si los datos siguen llegando bien.

---

## 1. Arrancar la app

### La primera vez (en el ThinkPad, con Linux)

Abre una terminal en la carpeta del proyecto y escribe, una línea cada vez:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cd interfaz
npm ci
npm run demo
```

Cuando veas un mensaje con `http://127.0.0.1:8000`, abre esa dirección en Chrome. Pulsa F11 para la pantalla completa.

### Las siguientes veces

Desde la carpeta del proyecto:

```bash
source .venv/bin/activate
python -m servidor
```

Y abre de nuevo http://127.0.0.1:8000 en Chrome.

### En Windows

Desde la carpeta `interfaz`, en PowerShell:

```powershell
npm run demo
```

### Para cerrarla

Pulsa Ctrl+C en la terminal. Cerrar la pestaña de Chrome no basta: el servidor sigue encendido.

---

## 2. Cómo está organizada la pantalla

Arriba hay una barra con seis secciones y un botón:

| Sección | Para qué sirve, en una frase |
|---|---|
| **Inicio** | Portada: de qué va el proyecto y accesos rápidos al resto |
| **Explorar** | El laboratorio: cambias cosas y ves el resultado al instante |
| **Región operativa** | Un mapa que dice dónde funciona el enlace y dónde no |
| **Experimentos** | Los siete estudios del informe (E1 a E6 y Wi-Fi), ya calculados |
| **Método** | La prueba de que el cálculo es correcto, los supuestos y las referencias |
| **Conclusiones** | Las cinco recomendaciones, con sus números |
| **Presentar** (botón) | Recorrido guiado de 7 pasos para la demo |

No hace falta seguir un orden. Si no sabes por dónde empezar: Inicio, luego Explorar.

---

## 3. Inicio

Es la portada. Tiene una escena 3D que puedes girar con el ratón y unas tarjetas que llevan a cada sección. No calcula nada: sirve para situarse.

---

## 4. Explorar (la sección principal)

La pantalla tiene tres zonas:

```
+-------------+---------------------------+----------------+
|  Controles  |       Escena 3D           |   Resultados   |
|  (izquierda)|   (LED, luz, receptor)    |   (derecha)    |
+-------------+---------------------------+----------------+
```

### 4.1 La barra de arriba

- **Escenarios de partida:** un desplegable para cargar un caso ya preparado. "E0" es el caso de referencia: todo limpio, receptor justo debajo del LED. Úsalo para volver a empezar.
- **Vista 3D / Lateral / Superior:** cambia el punto de vista de la cámara. La lateral es la más clara para ver la distancia y los ángulos.
- **Capas de la escena:** muestra u oculta elementos del dibujo (cono de luz, rayo, polvo, etc.).
- **Deshacer / Rehacer:** vuelve atrás o adelante si cambiaste algo sin querer. También con Ctrl+Z y Ctrl+Y.
- **Comparar A/B:** guarda la situación actual como "A" para compararla con la siguiente (sección 4.5).

### 4.2 Los controles (columna izquierda)

Están agrupados en bloques que se abren y cierran:

**Posición**
- **d, distancia LED–PD:** a cuántos metros en línea recta está el receptor del LED. Lo mínimo son 4 m, porque es la altura entre el techo y el receptor. También puedes **arrastrar el receptor** en la escena con el ratón, o moverlo con las flechas del teclado.

**Entorno**
- **Polvo:**
  - *Modelo de polvo:* "fijo" (siempre la misma cantidad), "lognormal" (la cantidad sube y baja al azar alrededor de una media; es el más realista) o "Beta".
  - *β medio:* cuánto polvo hay. 0 es aire limpio; 0.2 es polvo moderado; 0.5 es mucho.
  - *σ_ln:* cuánto varía el polvo de un momento a otro (solo en lognormal).
- **Bloqueo:**
  - *p_b:* probabilidad de que algo tape la luz en un momento dado. 0.1 significa "el 10 % del tiempo hay algo delante".
- **Temperatura:**
  - *T_a:* temperatura del ambiente en la nave, en °C.

**Hardware**
- **P_t:** potencia de luz del LED, en vatios.
- **FOV del receptor:** el ángulo de visión del sensor. Más grande ve más lejos hacia los lados, pero también recoge más luz ambiental (más ruido).
- **I_bg:** cuánta luz ambiental (sol, otras lámparas) llega al sensor. Es ruido.

**Simulación**
- **Realizaciones por punto:** cuántas veces se repite el sorteo del polvo y del bloqueo. Más repeticiones es más preciso pero más lento. 1000 va bien.
- **Semilla:** el número que fija el azar. Con la misma semilla salen siempre los mismos resultados. Déjala en 42.

Si escribes un valor que no tiene sentido, aparece un aviso rojo junto al control y la app sigue mostrando el último resultado válido. No se rompe nada.

### 4.3 La escena 3D (centro)

- **Girar:** arrastra con el botón izquierdo en una zona vacía.
- **Acercar o alejar:** rueda del ratón.
- **Mover el receptor:** arrástralo. La distancia y el ángulo se actualizan al momento; los resultados, al soltar.
- **Qué se ve:**
  - el LED en el techo;
  - el cono de luz;
  - el receptor;
  - un rayo entre los dos (en línea discontinua si el receptor está fuera de su ángulo de visión);
  - partículas si hay polvo;
  - un obstáculo si hay bloqueo.

### 4.4 Los resultados (columna derecha)

Arriba está el **estado del enlace**: un texto con icono que dice "Cumple" o "No cumple". Debajo, las tarjetas:

| Tarjeta | Qué significa en palabras simples | Bueno si... |
|---|---|---|
| **Outage** | En qué porcentaje del tiempo el enlace está caído. Va con un intervalo, por ejemplo [0.25, 0.30], que es el margen de incertidumbre | Cerca de 0 |
| **BER media** | De cada bit enviado, qué fracción llega mal. 10⁻³ es uno de cada mil | 10⁻³ o menos |
| **SNR media** | Cuánto más fuerte es la señal que el ruido, en decibelios | Por encima de 9.8 dB |
| **Margen nominal** | Cuántos dB sobran respecto al mínimo, sin contar el bloqueo | Positivo |
| **Potencia recibida** | Cuánta luz llega al sensor | Cuanta más, mejor |

Debajo hay pestañas con gráficos:

- **Enlace:** el detalle del punto actual.
  - **Pérdidas:** en qué se va la potencia por el camino (distancia, polvo, calor).
  - **Ruido:** qué ruido domina (casi siempre, el de la luz ambiental).
  - **SNR:** cómo se reparten los sorteos respecto al umbral.
- **Curvas vs distancia:** cómo cambian BER y outage si alejas el receptor. Una línea vertical marca dónde está ahora.

Algunas tarjetas de texto ("Con polvo fijo...", "Con bloqueo...") aparecen junto a un dato cuando el resultado puede parecer raro, y explican por qué.

### 4.5 Comparar dos situaciones (A/B)

1. Prepara una situación, por ejemplo con polvo fijo.
2. Pulsa **Comparar A/B**: se guarda como A.
3. Cambia algo, por ejemplo el modelo a lognormal.
4. Cada tarjeta muestra A en pequeño arriba y la situación actual (B) debajo.

Es la forma más rápida de demostrar el efecto de un solo cambio.

### 4.6 Exportar

Cada gráfico tiene botones **CSV** (los datos, para Excel) y **PNG** (la imagen, para las diapositivas).

---

## 5. Región operativa

Un mapa de colores con el polvo (β) en un eje y la distancia (d) en el otro.

- **Colores:** claro significa BER alta (mal); oscuro, BER baja (bien).
- **Línea blanca:** la frontera donde la BER vale justo 10⁻³. A un lado funciona y al otro no.
- **"Tu punto":** la situación que tenías en Explorar, marcada en el mapa.
- **Distancia máxima segura:** hasta dónde puedes alejar el receptor con ese polvo, sin pasar el límite.
- **Selector "E5 del informe" / "Mi escenario":**
  - "E5 del informe" es el mapa precalculado del trabajo;
  - "Mi escenario" lo calcula con tus parámetros de Explorar.

  Si tus parámetros no coinciden con E5, la app te avisa y no marca el punto en el mapa del informe, para no mezclar cosas distintas.
- **Lognormal / fijo:** cambia entre los dos modelos de polvo para ver cuánto alcance cuesta la variabilidad.

El mapa 3D también se puede girar.

---

## 6. Experimentos

Una lista a la izquierda con los estudios: E0 a E6 y Wi-Fi. Al elegir uno se ve:

- qué pregunta responde y qué parámetros cambia;
- su gráfico (ya calculado, abre al instante);
- un aviso de alcance si el gráfico no depende de lo que tienes en Explorar.

Botones útiles:

- **Recalcular:** lo vuelve a simular. Avisa de cuánto tardará, muestra una barra de progreso y tiene **Cancelar**. Lo recalculado se guarda mientras la app siga abierta.
- **Abrir su configuración en Explorar:** carga ese caso en el laboratorio para tocarlo a mano.
- **CSV / PNG:** como en Explorar.

Qué estudia cada uno, en corto:

| Experimento | Pregunta |
|---|---|
| E0 | ¿Cómo va el enlace en condiciones ideales? |
| E1 | ¿Cuánto polvo aguanta a 9 m? |
| E2 | ¿Hasta qué distancia llega, con y sin polvo? |
| E3 | ¿Cuánto daño hace el bloqueo? |
| E4 | ¿Cuánto daño hace el calor? |
| E5 | ¿Qué combinaciones de polvo y distancia son seguras? (el mapa de la Región operativa) |
| E6 | ¿Qué pasa con todo a la vez? |
| Wi-Fi | ¿Cómo se compara con Wi-Fi de 5 GHz? |

---

## 7. Método

Tres apartados:

- **Validación:** compara la fórmula de la BER con una simulación bit a bit de un millón de bits. Si los puntos caen dentro de sus barras de error, el cálculo está bien hecho. Resultado: 7 de 7.
- **Supuestos:** qué se ha supuesto y por qué (por ejemplo, que el ruido es gaussiano).
- **Referencias:** los artículos científicos en los que se basa cada fórmula (R1 a R16).

---

## 8. Conclusiones

Cinco filas, una por recomendación. Cada una tiene:

- el factor (polvo, bloqueo, geometría, temperatura);
- la frase de la recomendación y el dato que la respalda, calculado en vivo;
- **Ver en Explorar:** abre el laboratorio con la situación "antes" fijada como A y la situación "después" como B, para enseñarla en directo.

---

## 9. Modo presentación (botón Presentar)

Es la demo automática. Lleva la app paso a paso por las situaciones importantes y resalta lo que hay que mirar.

1. Pulsa **Presentar**.
2. Espera a "Preparando el recorrido" (unos segundos). Precalcula todo para que luego nada espere.
3. Avanza con la **flecha derecha** o **AvPág** (también funciona un mando de presentaciones). Retrocede con la **flecha izquierda** o **RePág**.
4. **Esc** sale. Al salir, la app vuelve exactamente a como la tenías, incluido el historial de deshacer.

Los 7 pasos:

1. Referencia E0.
2. Enlace limpio.
3. Polvo lognormal y polvo fijo.
4. Bloqueo.
5. Barrido E1 y región operativa.
6. Wi-Fi y validación.
7. Cierre.

Cada paso muestra abajo una frase con las cifras del momento.

---

## 10. Si algo falla

| Problema | Solución |
|---|---|
| "No se puede conectar con la API local" | El servidor no está encendido. Vuelve a lanzar `npm run demo` o `python -m servidor`. |
| "El puerto 8000 está ocupado" | Quedó un servidor anterior encendido. Ciérralo con Ctrl+C en su terminal, o cierra los procesos `python` que hayan quedado. |
| La escena 3D va lenta | Cierra otras pestañas y programas. Usa la vista Lateral, que es más ligera. |
| Un resultado no cambia al mover un control | Mira si hay un aviso de alcance: algunos gráficos (los precalculados) no dependen de Explorar. |
| Un valor sale en rojo junto a un control | El valor no es válido (por ejemplo, una distancia menor de 4 m). Corrígelo; la app sigue mostrando el último resultado bueno. |
| Me he perdido | Escenarios de partida, E0. O Deshacer hasta volver. |
| La app falla durante la presentación | Plan B: sigue con las figuras de las diapositivas. |
