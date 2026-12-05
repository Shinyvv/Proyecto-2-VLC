# Supuestos, Decisiones de Diseño y Limitaciones

Convención: **[B]** respaldado por bibliografía · **[S]** supuesto o simplificación · **[D]** decisión de diseño.

## Supuestos del escenario y canal

- **Recinto [S]:** nave industrial de 20×20 m, techo a 5 m, receptor a 1 m de altura (`dz = 4 m`).
- **Geometría y FOV [D]:** en el baseline (E0, E3, E4) se usa `FOV = 60°`. En los barridos que alcanzan `d = 9 m` (E1, E2, E5, E6), la calibración (Etapa 3) mostró que el ángulo de incidencia a `d = 9 m` es `63.6° > 60°`, por lo que `FOV = 60°` corta la línea de vista geométricamente. Siguiendo R13, en E1, E2, E5 y E6 se usa `FOV = 90°`. Para que ampliar el FOV no resulte gratuito, la fotocorriente ambiental escala con el ángulo sólido proyectado: `I_bg(FOV) = I_bg,ref * (sin(FOV) / sin(60°))^2` (`scale_i_bg_with_fov: true`).
- **Polvo [B]+[S]:** atenuación exponencial de Beer-Lambert `exp(-beta * d)`. En E1, E5 y E6 se usa el modo estocástico `lognormal` (`sigma_ln = 0.35`) **[S]** para que la métrica de `outage` capture fluctuaciones de concentración y no sea binaria; en E2/Wi-Fi se usa `fixed` para aislar la curva de alcance. Se omite la componente dispersada **[D]** (respaldado por R4 para enlaces cortos a 1 Mb/s).
- **Bloqueo [S]:** evento binario Bernoulli con probabilidad `p_b` en `[0, 0.3]` que anula la ganancia LOS (produciendo `BER = 0.5` durante el bloqueo, por lo que `BER_promedio ≈ 0.5 * p_b`; la métrica informativa para bloqueo es el **outage**, no el BER).
- **Temperatura [B cualitativo, S cuantitativo]:** modelo lineal `P_t(T_j) = P_t,25 * [1 - k_T * (T_j - 25)]` con `T_j = T_a + R_th * P_disip`, `R_th = 20 K/W`, `P_disip = 3 W`, `k_T = 0.003 K^-1`. R14 provee solo orden de magnitud para LEDs RGB; se presenta E4 como análisis de sensibilidad.
- **Modulación [D]:** OOK-NRZ sin codificación de canal ni ecualización (`Rb = 1 Mb/s < ~3 MHz` de R10), con `P_t` como potencia óptica promedio (niveles `0` y `2 * P_t`), umbral `I_1 / 2` y `BER = Q(sqrt(SNR))`.

## Limitaciones declaradas

1. **Sin mediciones experimentales:** los resultados provienen de un modelo simplificado y no equivalen a mediciones en planta real.
2. **Fenómenos omitidos:** multitrayecto/reflexiones en paredes, dispersión de Mie explícita, ISI por ancho de banda del LED, turbulencia térmica, ensuciamiento progresivo de lentes y movimiento continuo del receptor.
3. **Parámetros barridos:** `beta`, `p_b`, `T_a` e `I_bg` son hipótesis paramétricas, no datos medidos de una fábrica específica.
4. **Comparación parcial con Wi-Fi 5 GHz:** el modelo RF (R13 / Perahia & Stacey con `sigma_shad = 4.0 dB` **[S]**) no incluye interferencia electromagnética industrial (EMI), ventaja clave del VLC según R11, y el polvo no afecta a la banda de 5 GHz.
5. **Validación Monte Carlo:** comparte el supuesto gaussiano del ruido, por lo que valida la implementación numérica del código OOK, no el modelo físico del canal.
6. **Umbral de operación:** `BER <= 1e-3` es una convención de enlace utilizable [S].

## Recomendaciones para la industria (derivadas de E1–E6)

1. **Limitar el alcance por luminaria en zonas polvorientas (E1, E2, E5):** con polvo moderado (`beta = 0.2 m^-1`), el alcance efectivo bajo `BER <= 10^-3` se reduce drásticamente frente al aire limpio; se recomienda densificar luminarias (espaciamiento <= 5–6 m horizontales).
2. **Diversidad espacial contra bloqueo (E3):** el bloqueo genera interrupción proporcional a `p_b` independientemente del margen de SNR. En pasillos con AGVs o maquinaria móvil, desplegar múltiples luminarias con cobertura solapada es más efectivo que subir `P_t`.
3. **Compromiso FOV vs. luz ambiental (E0–E2):** ampliar el FOV de `60°` a `90°` evita el corte geométrico lateral pero incrementa `I_bg` y el ruido shot; usar filtros ópticos pasa-banda y concentradores adecuados al radio de celda.
4. **Gestión térmica como factor secundario (E4):** la temperatura ambiente (25–70 °C) degrada la SNR en ~1.7 dB; en enlaces con margen holgado no compromete la BER, pero en zonas límite con polvo puede empujar al enlace sobre el umbral `10^-3`, por lo que conviene disipación térmica adecuada en el LED.
5. **Mantenimiento preventivo de ópticas:** aunque no se modela explícitamente la deposición de polvo sobre lentes, los resultados de `beta` muestran que pérdidas ópticas adicionales reducen rápidamente el margen de enlace.
