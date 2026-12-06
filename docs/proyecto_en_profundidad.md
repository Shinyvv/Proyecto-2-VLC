# Simulador de Enlace VLC Industrial — Documento en profundidad

> **Propósito de este documento:** describir de forma completa el proyecto, sus módulos y cada funcionalidad, para servir de base al rediseño de la interfaz (UI/UX). Cada "bloque" tiene su sección con subsecciones: **qué es**, **qué entra / qué sale**, **cómo funciona**, **cómo se presenta hoy** y **implicaciones de diseño** (fricciones detectadas y oportunidades).
>
> Fuente: lectura completa del código en `src/vlc/`, `app/`, `config/`, `docs/`, `run_all.py` y `tests/` (diciembre 2026).
>
> **Nota (fase 8 del rediseño):** la app Streamlit que describe este documento (`app/app.py`, `app/state.py`, `app/cache.py` y `app/components/`) se retiró al cerrar el rediseño. Sigue en el historial de git. Se conserva `app/core/`, que usa la API. La interfaz actual está en `interfaz/` y se documenta en `docs/rediseno/`.

---

## Índice

1. [Visión general](#1-visión-general)
2. [Arquitectura y estructura del repositorio](#2-arquitectura-y-estructura-del-repositorio)
3. [Bloque A — Configuración y experimentos (YAML)](#3-bloque-a--configuración-y-experimentos-yaml)
4. [Bloque B — Motor físico (`src/vlc`)](#4-bloque-b--motor-físico-srcvlc)
5. [Bloque C — Motor de simulación y métricas](#5-bloque-c--motor-de-simulación-y-métricas)
6. [Bloque D — Comparación con Wi-Fi 5 GHz](#6-bloque-d--comparación-con-wi-fi-5-ghz)
7. [Bloque E — Ejecución batch y figuras estáticas](#7-bloque-e--ejecución-batch-y-figuras-estáticas)
8. [Bloque F — Capa lógica de la app (`app/core`, estado, caché)](#8-bloque-f--capa-lógica-de-la-app)
9. [Bloque G — Barra lateral (controles globales)](#9-bloque-g--barra-lateral-controles-globales)
10. [Bloque H — Pestaña Escenario](#10-bloque-h--pestaña-escenario)
11. [Bloque I — Pestaña Enlace](#11-bloque-i--pestaña-enlace)
12. [Bloque J — Pestaña Barridos (E1–E5)](#12-bloque-j--pestaña-barridos-e1e5)
13. [Bloque K — Pestaña Comparación](#13-bloque-k--pestaña-comparación)
14. [Bloque L — Pestaña Validación Monte Carlo](#14-bloque-l--pestaña-validación-monte-carlo)
15. [Bloque M — Sistema visual (tema, color, KPI, presentación)](#15-bloque-m--sistema-visual)
16. [Bloque N — Validación de entradas y mensajes](#16-bloque-n--validación-de-entradas-y-mensajes)
17. [Bloque O — Exportación](#17-bloque-o--exportación)
18. [Bloque P — Material complementario (notebook, docs, presentación, tests)](#18-bloque-p--material-complementario)
19. [Usuarios, tareas y flujos](#19-usuarios-tareas-y-flujos)
20. [Rendimiento y presupuesto de latencia](#20-rendimiento-y-presupuesto-de-latencia)
21. [Diagnóstico UX consolidado y propuesta de arquitectura de información](#21-diagnóstico-ux-consolidado-y-propuesta)
22. [Anexos: glosario, inventario de controles, catálogo de mensajes, columnas de datos](#22-anexos)

---

## 1. Visión general

### 1.1 Qué es

Un **simulador modular en Python** que evalúa un enlace de **comunicación por luz visible (VLC)** dentro de una **nave industrial** con condiciones adversas. Un LED en el techo transmite datos modulando su intensidad (OOK-NRZ, 1 Mb/s) hacia un fotodetector a 1 m del suelo.

Responde a la pregunta: **¿con qué fiabilidad funciona el enlace cuando hay polvo, obstáculos móviles y calor?**

### 1.2 Las dos métricas del enunciado

| Métrica | Qué mide | Umbral / criterio |
|---|---|---|
| **BER** (tasa de error de bit) | Eficiencia: fracción de bits erróneos, promediada sobre realizaciones | `BER ≤ 10⁻³` = enlace utilizable |
| **Outage** (probabilidad de interrupción) | Confiabilidad: `P(SNR < γ_th)`, fracción de realizaciones en que el enlace "cae" | Orientativo: ≤ 1 % cumple, ≤ 10 % atención, > 10 % no cumple |

Métricas auxiliares: **SNR eléctrica** (dB), **potencia recibida** P_r (W/dBm), umbral **γ_th** (SNR para BER = 10⁻³ ≈ 9.8 dB).

### 1.3 Los cuatro factores físicos

1. **Geometría Lambertiana (LOS):** pérdida por distancia y ángulos; corte si el LED cae fuera del campo de visión (FOV) del receptor.
2. **Polvo:** atenuación de Beer-Lambert `exp(−β·d)`; β puede ser fijo o aleatorio (lognormal / Beta).
3. **Bloqueo:** evento Bernoulli con probabilidad `p_b` que anula la señal (AGV, grúa, persona).
4. **Temperatura:** reduce la potencia óptica del LED y aumenta el ruido térmico.

Más una **comparación parcial** con Wi-Fi 5 GHz.

### 1.4 Formas de usarlo

| Superficie | Para qué | Público |
|---|---|---|
| **App Streamlit** (`app/app.py`) | Exploración interactiva y demo en vivo | Presentación académica, evaluadores, estudiante |
| `run_all.py` | Reproducir todos los experimentos y figuras (CSV + PNG) | Informe / reproducibilidad |
| `notebooks/demo.ipynb` | Resultados guardados + explorador ipywidgets | Alternativa heredada |
| `pytest` | 38 pruebas de física y lógica de la app | Desarrollo |

### 1.5 Resultados de referencia (para calibrar expectativas visuales)

| Caso | d | BER | Outage |
|---|---|---|---|
| E0 referencia (aire limpio, FOV 60°) | 4 m | ≈ 0 (SNR 43.2 dB, P_r ≈ 4.9 µW) | 0 |
| Solo polvo β = 0.15 lognormal | 6 m | 1.2·10⁻⁴ | 0.017 |
| Solo bloqueo p_b = 0.10 | 6 m | 0.050 (= 0.5·p_b) | 0.10 |
| Solo temperatura 65 °C | 6 m | ≈ 10⁻⁵⁷ | 0 |
| E6 combinado | 6 m | 0.053 | 0.13 |

**Lectura para diseño:** los valores de BER abarcan desde ~10⁻⁵⁷ hasta 0.5. Cualquier visualización necesita **escala logarítmica con piso** (la app usa 10⁻¹² y muestra "< 1e-12").

---

## 2. Arquitectura y estructura del repositorio

### 2.1 Árbol

```
VLC/
├── config/                 # Bloque A: YAML base + 7 experimentos (E0–E6)
├── src/vlc/                # Bloques B, C, D: física pura, sin UI
│   ├── config.py           #   dataclasses + carga/fusión/validación YAML
│   ├── transmitter.py      #   LED Lambertiano, potencia vs temperatura, OOK
│   ├── channel.py          #   ganancia LOS, polvo, bloqueo → P_r
│   ├── receiver.py         #   ruido shot/térmico, SNR, detector OOK
│   ├── metrics.py          #   BER Q(√SNR), umbral, Wilson, Monte Carlo, outage
│   ├── simulation.py       #   bucle de realizaciones y barridos → DataFrame
│   ├── comparison.py       #   modelo Wi-Fi 5 GHz
│   ├── visualization.py    #   figuras matplotlib (Bloque E)
│   └── environment/        #   procesos estocásticos: polvo, bloqueo, temperatura
├── app/                    # Bloques F–O: aplicación Streamlit
│   ├── app.py              #   orquestador (sin física)
│   ├── state.py            #   session_state, presets, sincronización d ↔ x
│   ├── cache.py            #   run() memorizado
│   ├── core/               #   lógica pura testeable (params, presets, geometry, data, paths)
│   └── components/         #   sidebar, scene, link, sweeps, comparison, validation, theme, export
├── results/{data,figures}/ # salidas de run_all.py
├── run_all.py              # Bloque E
├── notebooks/demo.ipynb    # Bloque P
├── docs/                   # supuestos, referencias, guion de presentación
└── tests/                  # 38 pruebas
```

### 2.2 Principio rector: separación física / interfaz

- **Toda la física vive en `src/vlc/`.** La app nunca reimplementa ecuaciones: siempre llama a `vlc.simulation.run` (vía caché) o a `vlc.channel.gain`.
- `app/core/` es **lógica pura sin Streamlit** (testeable).
- `app/components/` solo dibuja.

**Implicación de diseño:** un rediseño de UI (incluso en otra tecnología: React, Dash, etc.) puede reutilizar `src/vlc` y gran parte de `app/core` tal cual. La "API" efectiva es: *construir un `SimConfig` → `run(cfg)` → `DataFrame` con métricas*.

### 2.3 Flujo de datos de la app

```
Controles (sidebar)  ──►  session_state  ──►  UIParams
                                                 │ apply_params(base_preset, params)
                                                 ▼
                                            SimConfig  ──► validate_params ──► avisos/errores
                                                 │
                       ┌─────────────────────────┼──────────────────────────┐
                       ▼                         ▼                          ▼
               scene_geometry (sin azar)   cached_run(cfg)           preset_config(Ex) (ignora sidebar)
                 Escenario                 Enlace, Comparación        Barridos, Validación
```

> **Hallazgo clave para UX:** las pestañas **Barridos** y **Validación** NO usan los parámetros de la barra lateral (salvo la semilla). Usan los YAML de cada experimento. La interfaz actual no lo comunica con suficiente fuerza (ver §21).

### 2.4 Dependencias

numpy, scipy, pandas, matplotlib, pyyaml, pytest, jupyter, ipywidgets, **streamlit ≥ 1.67**, **plotly ≥ 5.20**. Python ≥ 3.10. La app es 100 % local (sin red ni cuentas).

---

## 3. Bloque A — Configuración y experimentos (YAML)

### 3.1 Qué es

El conjunto de parámetros que define un escenario. Vive en `config/base.yaml` y en 7 archivos de experimento que **heredan** de la base (`extends: "../base.yaml"`) y solo sobrescriben lo que cambia.

### 3.2 Modelo de datos (`SimConfig`)

Seis grupos, cada uno una dataclass en `src/vlc/config.py`:

#### 3.2.1 `experiment`
| Campo | Defecto | Significado |
|---|---|---|
| `name`, `description` | — | Identificación; la descripción "E1: texto" alimenta la etiqueta del preset |
| `seed` | 42 | Semilla de reproducibilidad |
| `n_realizations` | 1000 | Realizaciones aleatorias por punto |
| `n_bits_mc` | 100 000 | Bits por punto en Monte Carlo |
| `ber_target` | 1e-3 | Umbral de BER |
| `sweep` | `{}` | Variables a barrer → producto cartesiano |

#### 3.2.2 `geometry`
| Campo | Defecto | Nota |
|---|---|---|
| `room_length_m`, `room_width_m` | 20, 20 | Solo para dibujar y limitar el slider |
| `ceiling_height_m` | 5 | |
| `tx_position_m` | [0, 0, 5] | LED en el techo, centro de la nave |
| `tx_normal` / `rx_normal` | abajo / arriba | Normales paralelas ⇒ φ = ψ |
| `rx_height_m` | 1 | ⇒ separación vertical **dz = 4 m** (distancia mínima) |
| `rx_lateral_offset_m` | 0 | **Único grado de libertad de posición** (el receptor solo se mueve en x) |

Propiedades derivadas: `distance_m = √(dz² + x²)`, `lateral_offset_for_distance(d)`.

#### 3.2.3 `transmitter`
`p_t_25_w` = 1 W (potencia óptica media a 25 °C), `half_angle_deg` = 60° (semiángulo de media potencia), `data_rate_bps` = 1 Mb/s, `p_disip_w` = 3 W, `r_th_k_per_w` = 20 K/W, `k_t_per_k` = 0.003 K⁻¹.

#### 3.2.4 `receiver`
`area_m2` = 1 cm², `responsivity` = 0.53 A/W, `filter_transmittance` = 1, `refractive_index` = 1.5, `fov_deg` = 60°, `i_bg_a` = 1 mA (luz ambiental), `scale_i_bg_with_fov` = true, `fov_ref_deg` = 60°, `noise_bandwidth_hz` = 1 MHz, `r_f_ohm` = 10 kΩ.

#### 3.2.5 `environment`
- `dust`: `model` ∈ {fixed, lognormal, beta}, `beta_per_m`, `sigma_ln`, `beta_max_per_m` = 1.5, `alpha` = 2, `beta_shape` = 5.
- `blockage`: `p_b`.
- `temperature`: `t_a_c`.

#### 3.2.6 `wifi_comparison`
`enabled`, `freq_hz` = 5 GHz, `tx_power_dbm` = 20, `breakpoint_m` = 5, `post_bp_exponent` = 3.5, `noise_psd` = −174 dBm/Hz, `bandwidth_hz` = 1 MHz, `shadowing_std_db` = 4, `blockage_loss_db` = 15.

### 3.3 Carga, herencia y validación

- `load_config(path)` lee el YAML, resuelve `extends` y hace **fusión profunda** sobre la base.
- `from_dict` construye las dataclasses y llama a `validate()`, que lanza `ValueError` con mensaje en español si algo está fuera de rango (p. ej. `fov_deg debe estar en (0, 90]`).

### 3.4 Catálogo de experimentos (presets)

| Clave | Nombre | Cambia respecto a la base | Barrido | Realizaciones |
|---|---|---|---|---|
| **E0** | Referencia | nada (d = 4 m, aire limpio, 25 °C, FOV 60°) | — | 1000 |
| **E1** | Polvo | d = 9 m, FOV 90°, polvo lognormal σ = 0.35 | β: 13 valores 0–0.25 | 2000 |
| **E2** | Distancia | FOV 90° | d 4–9 m (11) × β {0, 0.2} | 1000 |
| **E3** | Bloqueo | — | p_b 0–0.30 (7) | 2000 |
| **E4** | Temperatura | — | T_a 25–70 °C (10) | 1000 |
| **E5** | Polvo × distancia | FOV 90°, lognormal | β 0–0.5 (11) × d 4–9 (11) | 1000 |
| **E6** | Combinado | d = 6 m, FOV 90°, β = 0.15 lognormal, p_b = 0.10, T_a = 65 °C | — | 2000 |

**Decisión de diseño documentada:** los experimentos que llegan a 9 m usan FOV = 90°, porque con FOV = 60° el receptor deja de "ver" el LED a partir de d ≈ 8 m. Esto cambia la referencia de SNR (ver §11.6).

### 3.5 Implicaciones de diseño

- Un preset es en realidad **dos cosas mezcladas**: (a) un punto de partida para los controles y (b) la definición de un barrido. La UI actual usa (a) en la barra lateral y (b) en la pestaña Barridos, con el mismo nombre "E1…E6". Conviene separar visualmente "Escenarios" de "Experimentos".
- Muchos parámetros del YAML **no están expuestos** en la UI (semiángulo del LED, área, responsividad, R_th, k_T, potencia Wi-Fi…). Un modo "avanzado" podría exponerlos.
- No existe **importar YAML** desde la UI (solo exportar).

---

## 4. Bloque B — Motor físico (`src/vlc`)

Cadena de transmisión modelada:

```
LED (P_t(T_j)) ─► canal LOS H0 ─► polvo exp(−βd) ─► bloqueo {0,1} ─► P_r ─► fotodetector R·P_r ─► + ruido ─► SNR ─► BER
```

### 4.1 Transmisor (`transmitter.py`)

- **Orden Lambertiano:** `m = −ln 2 / ln(cos Φ½)`; con Φ½ = 60° → m = 1.
- **Potencia vs temperatura:** `P_t(T_j) = P_t,25 · [1 − k_T·(T_j − 25)]`, recortada a ≥ 0.
- **OOK-NRZ:** bits {0,1} → potencia {0, 2·P_t} (P_t es la potencia media).
- Generación de bits equiprobables.

### 4.2 Canal óptico (`channel.py`)

- **Ganancia LOS** (vectorizada):
  `H0 = (m+1)·A / (2π d²) · cosᵐ(φ) · T_s · g(ψ) · cos(ψ)` si ψ ≤ FOV, si no 0.
- **Concentrador:** `g(ψ) = n² / sin²(FOV)` dentro del FOV. ⇒ **ampliar el FOV reduce la ganancia** (efecto contraintuitivo que la UI explica en un desplegable).
- **Ganancia total:** `H = H0 · exp(−β·d) · (0 si bloqueado, 1 si no)`.
- **Potencia recibida:** `P_r = P_t(T_j) · H`.
- Devuelve `ChannelOut(H0, H, P_r, d, φ, ψ)` — la app usa d, φ, ψ y H0 > 0 para la escena.

### 4.3 Receptor (`receiver.py`)

- **I_bg efectiva:** `I_bg · (sin FOV / sin 60°)²` si el escalado está activo (más FOV ⇒ más luz ambiental).
- **Ruido shot:** `σ²_shot = 2q·(R·P_r + I_bg)·B`.
- **Ruido térmico:** `σ²_th = 4kT·B / R_f`, con T = T_a.
- **SNR eléctrica:** `(R·P_r)² / (σ²_shot + σ²_th)`.
- **Detector OOK** (para Monte Carlo): corriente {0, 2R·P_r} + ruido gaussiano, umbral en R·P_r.

### 4.4 Procesos ambientales (`environment/`)

Interfaz común `sample(cfg, rng)` (Protocolo), y `EnvState(beta, blocked, t_j_c, t_a_c)` por realización.

#### 4.4.1 Polvo (`DustProcess`)
| Modo | β muestreado | Consecuencia en outage |
|---|---|---|
| `fixed` | β constante | Todas las realizaciones iguales ⇒ outage **solo 0 o 1** (escalón) |
| `lognormal` | `LogNormal(μ, σ)` con media = β | Outage **gradual** — el modo recomendado para barridos |
| `beta` | `β_max · U`, U ~ Beta(α, b) | Media = β_max·α/(α+b) ≈ 0.43 con defaults; el slider β no aplica |

#### 4.4.2 Bloqueo (`BlockageProcess`)
Bernoulli(p_b). Durante el bloqueo P_r = 0 ⇒ SNR = 0 ⇒ BER = 0.5. Por eso **BER media ≈ 0.5·p_b** y **outage ≈ p_b**: la BER no informa sobre el bloqueo; el outage sí.

#### 4.4.3 Temperatura (`TemperatureProcess`)
Determinista: `T_j = T_a + R_th·P_disip` (= T_a + 60 °C). Efecto pequeño: ~1.7 dB de SNR entre 25 y 70 °C.

### 4.5 Implicaciones de diseño

- Los conceptos **φ, ψ, FOV, cono de media potencia** son geométricos y se prestan a visualización directa (ya existe en Escenario).
- Hay **tres comportamientos no intuitivos** que la UI debe enseñar: (1) FOV mayor ⇒ menos SNR en el centro; (2) polvo fijo ⇒ outage binario; (3) bloqueo ⇒ BER sin significado. Hoy se explican con textos repetidos en varios sitios; se podría diseñar un patrón único de "insight contextual".

---

## 5. Bloque C — Motor de simulación y métricas

### 5.1 Métricas (`metrics.py`)

| Función | Qué hace |
|---|---|
| `q_func(x)` | Q(x) = ½·erfc(x/√2) |
| `ber_analytic(snr)` | BER OOK = Q(√SNR) |
| `snr_threshold_for_ber(1e-3)` | γ_th lineal (≈ 9.55 → 9.8 dB) |
| `wilson_ci(k, n)` | Intervalo de confianza 95 % de Wilson para proporciones |
| `ber_montecarlo(...)` | Simula n bits, cuenta errores, devuelve (BER, errores, IC) |
| `outage_probability(snr, γ_th)` | P(SNR < γ_th) con IC de Wilson |

### 5.2 Punto de simulación (`run_point`)

Para cada una de las `n_realizations`:
1. Muestrea β, bloqueo y T_j.
2. Calcula canal → SNR → BER analítica.

Luego agrega: medias de P_r, SNR (lineal y dB), BER (media y desviación), outage con IC, β muestreado medio, fracción bloqueada, T_j. Opcionalmente:
- **Monte Carlo bit a bit** sobre el estado medio no bloqueado (`run_mc=True`) → `ber_mc`, `mc_errors`, IC.
- **Wi-Fi** si `wifi_comparison.enabled`.

### 5.3 Experimento completo (`run`)

- Acepta ruta YAML o `SimConfig`.
- Construye el **producto cartesiano** del `sweep` (claves soportadas: `beta_per_m`, `distance_m`, `p_b`, `t_a_c`, `fov_deg`, `i_bg_a`, `k_t_per_k`).
- Usa `SeedSequence.spawn` ⇒ cada punto tiene su propio generador, **reproducible** e independiente.
- Devuelve un `DataFrame` (una fila por punto; columnas en §22.4) y opcionalmente guarda CSV. Añade `seed` y `git_hash`.

### 5.4 Implicaciones de diseño

- El **coste es lineal en puntos × realizaciones** (bucle Python por realización). Un barrido E5 a 200 realizaciones tarda ~4.5 s (§20). La UI debe tratar los barridos como **operaciones con progreso** y no como reacciones instantáneas.
- Cada resultado incluye **intervalos de confianza** para el outage: la UI debería mostrarlos siempre (hoy solo en tarjetas y barras de error).
- `fov_deg`, `i_bg_a` y `k_t_per_k` son barribles en el motor pero **no hay UI** para barridos personalizados: oportunidad de un "constructor de barridos".

---

## 6. Bloque D — Comparación con Wi-Fi 5 GHz

### 6.1 Modelo (`comparison.py`)

- **Pérdida de trayecto en dos pendientes:** espacio libre hasta 5 m; luego exponente 3.5.
- **Sombra log-normal** σ = 4 dB por realización.
- **Bloqueo RF:** misma p_b que VLC, pero solo +15 dB de pérdida (no corte total).
- **BPSK** en AWGN: BER = Q(√(2·SNR)); umbral propio para BER 10⁻³.
- Salidas: `wifi_path_loss_db`, `wifi_snr_db_mean`, `wifi_ber_mean`, `wifi_outage_prob` (+ IC).

### 6.2 Limitaciones (obligatorio comunicarlas)

No modela **EMI industrial** ni **multitrayecto**, y el polvo no afecta a 5 GHz ⇒ la comparación **favorece a Wi-Fi**. La ventaja principal de VLC (inmunidad a EMI) no aparece.

### 6.3 Implicaciones de diseño

El aviso de limitaciones es parte del contenido científico, no decoración: debe ser visible pero no gritón (hoy es un `st.warning` amarillo grande permanente).

---

## 7. Bloque E — Ejecución batch y figuras estáticas

### 7.1 `run_all.py`

Ejecuta en orden: E0–E5, sensibilidad E4 (d = 6 m, β = 0.2, FOV 90°), E6 y su **desglose por factor** (5 casos), validación Monte Carlo (7 valores de β, 1 M bits), Wi-Fi limpio y con polvo. Guarda 12 CSV en `results/data/` y 8 PNG en `results/figures/`.

### 7.2 Figuras (`visualization.py`, matplotlib)

| Figura | Contenido |
|---|---|
| `fig_e1_dust` | BER (log) y outage vs β |
| `fig_e2_distance` | BER vs d para β = 0 y 0.2 |
| `fig_e3_blockage` | Outage vs p_b con IC y referencia P_out = p_b |
| `fig_e4_temperature` | SNR y BER vs T_a (base y cerca de transición) |
| `fig_e5_heatmap` | log₁₀ BER sobre β × d con contorno BER = 10⁻³ |
| `fig_e6_combined` | Barras de BER y outage por factor |
| `fig_wifi_comparison` | BER vs d: VLC limpio, VLC polvo, Wi-Fi |
| `fig_mc_validation` | Q(√SNR) vs puntos MC con IC |

### 7.3 Implicaciones de diseño

- **E6 (desglose por factor) no existe en la app**: solo en `run_all.py` / notebook. Es probablemente la vista más comunicativa del proyecto ("¿qué factor pesa más?") y merece un lugar en la nueva UI.
- La app no muestra los **resultados precalculados** de `results/`; siempre recalcula. Una galería de resultados del informe sería útil para la presentación.

---

## 8. Bloque F — Capa lógica de la app

### 8.1 `app/core/params.py` — parámetros de UI

- **`UIParams`**: los 12 valores que controla la UI (β, modo de polvo, σ_ln, β_max, p_b, T_a, FOV, desplazamiento lateral, P_t, I_bg en mA, realizaciones, semilla).
- **`RANGES`**: rangos de cada control (tabla en §22.2).
- `params_from_config` / `apply_params`: conversión preset ↔ UI (convierte mA ↔ A; anula el barrido).
- **`validate_params(cfg)` → lista de `Issue(level, message)`** con niveles `error`, `warning`, `info` (catálogo en §22.3). Nunca lanza excepciones.
- `config_to_yaml` / `config_from_yaml`.

### 8.2 `app/core/presets.py`

Descubre `config/experiments/e*.yaml`, crea `PresetInfo(key, label, description, path, sweep)` con `sweep_summary` legible ("Barrido: β (m⁻¹) de 0 a 0.25 (13 puntos).").

### 8.3 `app/core/geometry.py` — geometría para dibujar

- `SceneGeometry`: posiciones TX/RX, dz, d, φ, ψ, FOV, `in_fov`, `in_half_power_cone`, H0, cajas de vista lateral y superior; radios de la huella de media potencia (`dz·tan Φ½` = 6.9 m) y de la zona FOV (`dz·tan FOV`).
- `cone_polygon`: polígono del cono recortado por la nave.
- `dust_visual(β)`: nº de partículas 40–600 y opacidad 0.15–0.8, saturando en β = 0.5.
- `obstacle_rect`: obstáculo de 0.8 m centrado en el punto medio del rayo.

### 8.4 `app/core/data.py` — preparación de datos

- Formateo: `scenario_label`, `format_power` (unidad legible + dBm), `format_ber` ("< 1e-12").
- Estado: `ber_status` (ok/bad), `outage_status` (ok ≤ 1 %, warn ≤ 10 %, bad).
- `link_point`, `distance_curve` (15 puntos de dz a borde de nave, ≤ 300 realizaciones, con Wi-Fi), `fov_cutoff_distance` (d = dz / cos FOV).
- **`SWEEPS`**: definición de E1–E5 para la app, con mallas **más finas que los YAML** concentradas en la "zona informativa":

| Barrido | Malla en la app | Realiz. por defecto | Usa modo polvo |
|---|---|---|---|
| E1 | β 0–0.06 (25 pts) + 0.07–0.20 (14 pts) | 1000 | Sí |
| E2 | d 4–9 paso 0.25 (21) × β {0, 0.1, 0.2} | 300 | Sí |
| E3 | p_b 0–0.30 paso 0.025 (13) | 2000 | No |
| E4 | T_a 25–70 paso 5 (10), + caso de sensibilidad | 500 | No |
| E5 | β 0–0.30 (16) × d 4.5–9 (19) = 304 pts | 200 | Sí |

- Validación MC: `mc_validation_config`, `mc_validation_table` (¿la BER analítica cae dentro del IC?, ¿≥ 100 errores?), `analytic_curve`.
- Todas las funciones aceptan un `runner` inyectable (caché en la app, `run` en tests).

### 8.5 `app/state.py` — estado de sesión

- Claves de `session_state` para cada parámetro (`p_beta`, `p_fov`, …), más `preset`, `presentation`, `p_distance`, `p_pos_mode`.
- `init_state`: arranca en **E0**.
- `on_preset_change`: **sobrescribe todos los controles** con los valores del preset.
- `reset_to_reference`: vuelve a E0.
- `sync_offset_from_distance` / `sync_distance_from_offset`: mantienen d y x coherentes.
- `persist_widget_state`: truco para que Streamlit no borre valores de controles ocultos (modo presentación).
- `base_config()`: el preset activo es la **plantilla** de todo lo no expuesto (p. ej., FOV de partida, geometría).

### 8.6 `app/cache.py`

`cached_run(cfg, run_mc)` serializa la config a JSON ordenado y la usa como clave de `st.cache_data` (máx. 256 entradas). Misma config ⇒ resultado instantáneo.

### 8.7 `app/app.py` — orquestador

1. Inicializa estado → dibuja barra lateral → determina tema (oscuro + presentación) → inyecta CSS.
2. Construye `cfg` y valida. Muestra errores/avisos arriba; notas `info` en un desplegable "Notas sobre el escenario actual (n)".
3. **Si hay errores: `st.stop()`** — no se dibuja ninguna pestaña.
4. Pestañas con **ejecución perezosa** (solo se calcula la abierta).

### 8.8 Implicaciones de diseño

- **Cambiar de preset borra los ajustes manuales sin aviso** y no hay indicador de "modificado respecto al preset".
- El preset activo condiciona valores ocultos (FOV inicial, etc.): dos usuarios con los mismos sliders pero distinto preset pueden ver resultados distintos solo si difieren campos no expuestos (hoy coinciden salvo FOV/geometría, que sí están expuestos, así que el riesgo es bajo, pero conceptualmente es opaco).
- La capa `core` ya es reutilizable; el rediseño puede centrarse en `components/`.

---

## 9. Bloque G — Barra lateral (controles globales)

### 9.1 Estructura actual (de arriba abajo)

1. **Modo presentación** (con icono de micrófono) (toggle).
2. **Experimento (preset)** (selectbox E0–E6) + resumen del barrido (caption) + botón **↺ Restablecer a referencia (E0)**.
3. **Polvo**
   - Radio *Fijo / Lognormal / Beta*.
   - Si Beta: slider β máximo (0.05–3.0) + caption con la media resultante.
   - Si no: slider β medio (0–1.5, paso 0.005); si Lognormal (y no presentación): slider σ_ln (0–1).
4. **Bloqueo y temperatura**: p_b (0–1, paso 0.01), T_a (−10–85 °C).
5. **Geometría y receptor**: FOV (10–90°); radio *Distancia d / Desplazamiento lateral*; slider correspondiente; caption "Techo 5 m · receptor a 1 m · separación vertical 4 m".
6. **Transmisor, ruido y simulación** (desplegable, oculto en presentación): P_t (0.1–5 W), I_bg (0–10 mA), realizaciones (100…5000), semilla.
7. Divisor + **Exportar configuración (YAML)** (deshabilitado si hay error).

Todos los controles tienen tooltip `help` con explicación física (§22.2).

### 9.2 Comportamiento

- Cada movimiento de slider ⇒ rerun completo de la app ⇒ recalcula la pestaña abierta (con caché).
- d y x se sincronizan por callback.

### 9.3 Fricciones detectadas

1. **Alcance ambiguo:** los controles parecen globales, pero solo afectan a Escenario, Enlace y Comparación. En Barridos y Validación solo cuenta la semilla.
2. **Rango de β desproporcionado:** 0–1.5 con paso 0.005 (300 posiciones), cuando la zona interesante es 0–0.3. Difícil ajustar con precisión arrastrando.
3. **Modo Beta** cambia el significado del control principal (β medio → β máximo) y la media resultante (~0.43 con defaults) cae ya en zona saturada.
4. **Doble modo d / x** con radio: carga cognitiva para un único grado de libertad. Podría resolverse con un solo control + lectura del otro, o arrastrando el receptor en la escena.
5. **Semilla escondida** en el desplegable pero referenciada desde Validación ("Se cambia en la barra lateral").
6. **No hay indicador de preset modificado** ni "deshacer".
7. **Sin agrupación por modelo mental**: mezcla "entorno" (polvo, bloqueo, T_a), "hardware" (FOV, P_t, I_bg), "posición" (d) y "simulación" (realizaciones, semilla).
8. El botón de exportar está al final, lejos de su contexto; no hay importar.

### 9.4 Oportunidades

- Reorganizar en **Escenario de partida → Entorno → Posición → Hardware → Simulación**.
- Escalas no lineales o entrada numérica + slider para β.
- "Chips" de estado del escenario siempre visibles (d, FOV, β, p_b, T_a) con edición en línea.
- Comparación A/B de escenarios (guardar escenario actual y contrastarlo).

---

## 10. Bloque H — Pestaña Escenario

### 10.1 Objetivo

Hacer **visible la geometría y el entorno**: dónde está el LED, el receptor, qué ángulo llega, si el LED está dentro del FOV, cuánto polvo y si hay obstáculo. No ejecuta simulación estocástica (instantáneo).

### 10.2 Contenido

1. **Fila de 5 métricas** (`st.metric`): Distancia d · Ángulo de incidencia ψ · FOV · Polvo β̄ (tooltip con `exp(−β·d)`) · Bloqueo p_b.
2. **Error** si ψ > FOV: "(emoji de prohibido) El rayo llega con ψ = … > FOV = …: el receptor no ve al LED."
3. **Vista lateral** (izquierda, 1.35 de ancho):
   - Neblina + partículas de polvo (densidad/opacidad ∝ β).
   - Cono del LED (amarillo, discontinuo, relleno suave).
   - FOV del receptor (azul, punteado).
   - Obstáculo rayado en el punto medio (opacidad ∝ p_b, satura en 0.3), hover "Bloquea la LOS el X % del tiempo".
   - **Rayo LOS**: verde sólido si se detecta; rojo discontinuo si no. Hover con d, φ, ψ.
   - Suelo, techo, poste del receptor, marcadores LED (rombo) y Receptor (cuadrado), etiqueta "d = …".
   - Ejes con escala 1:1; zoom automático al tramo LED–receptor ± 3 m.
4. **Vista superior** (derecha): nave 20 × 20, polvo, círculo de huella de media potencia (r = 6.9 m), círculo de zona FOV (o texto "FOV = 90°: toda la nave"), proyección del rayo.
5. Caption explicativo (oculto en presentación).

### 10.3 Fricciones

- El receptor **no se puede arrastrar**: la posición solo se cambia en la barra lateral, lejos de la escena.
- La vista superior es poco informativa (el receptor solo se mueve en una línea).
- 5 métricas en fila no escalan a pantallas estrechas.
- El color del rayo (verde/rojo) es el único indicador de estado en la figura; se refuerza con estilo de línea (bien) pero la leyenda queda abajo.

### 10.4 Oportunidades

- Escena como **controlador directo** (arrastrar receptor, ver d/ψ en vivo).
- Superponer en la escena el estado del enlace (BER/outage) para unir "causa" y "efecto".
- Vista 3D opcional o vista lateral más protagonista.

---

## 11. Bloque I — Pestaña Enlace

### 11.1 Objetivo

Responder **"¿funciona el enlace en este punto?"** y **"¿cómo cambia con la distancia?"**.

### 11.2 Tarjetas KPI (4)

| Tarjeta | Valor | Subtexto | Estado |
|---|---|---|---|
| SNR eléctrica promedio | "43.2 dB" | Umbral γ_th = 9.80 dB · FOV | ok si ≥ γ_th |
| BER promedio | "< 1e-12" / "1.23e-04" | Objetivo ≤ 10⁻³ | ok / bad |
| Probabilidad de interrupción | "0.017" | IC 95 % [a, b] | ok / warn / bad |
| Potencia recibida promedio | "4.89 µW" | "−23.1 dBm" | neutral |

Cada tarjeta: borde izquierdo de color + fondo tenue + **icono y texto** ("Cumple", "Atención", "No cumple", cada uno con su emoji) — no depende solo del color. Tooltip vía atributo `title` (no accesible en táctil/teclado).

### 11.3 Notas contextuales

`st.info` si hay bloqueo ("mira el outage") o polvo fijo ("outage solo 0 o 1"). Ocultas en presentación.

### 11.4 Curvas contra distancia

Figura de **3 paneles** (sin doble eje): BER (log) · Outage (con barras IC) · SNR (dB, enmascarada donde BER ≈ 0.5). Elementos:
- Círculo abierto marcando el **punto actual**.
- Línea de umbral BER 10⁻³ y γ_th.
- **Línea vertical de corte por FOV** con etiqueta "Corte por FOV (x m)".
- 15 distancias desde 4 m hasta el borde de la nave (~10.8 m), ≤ 300 realizaciones.

### 11.5 Tabla/CSV

Botón "Datos de las curvas (CSV)".

### 11.6 Desplegable "¿Por qué la referencia E0 cambia con el FOV?"

Tabla E0 con FOV 60° vs 90° (SNR, BER) + explicación: ganancia del concentrador `n²/sin²FOV` y escalado de I_bg.

### 11.7 Fricciones

- Las curvas usan como máximo 300 realizaciones aunque el usuario elija 5000 (se indica en caption, que se oculta en presentación).
- Las curvas calculan Wi-Fi aunque esta pestaña no lo muestre (se reutiliza la caché en Comparación — deliberado, pero invisible).
- Criterio de outage (1 % / 10 %) es "orientativo" y no configurable; el umbral BER tampoco es editable desde la UI.
- La tarjeta de P_r no tiene estado; podría mostrar margen respecto a la sensibilidad.

### 11.8 Oportunidades

- Mostrar **margen** (SNR − γ_th en dB) como dato principal: es la cifra más accionable.
- Desglose tipo "cascada" de pérdidas (geométrica, polvo, temperatura) en dB.
- Unir Escenario + Enlace en una sola vista "Explorar" (causa ↔ efecto).

---

## 12. Bloque J — Pestaña Barridos (E1–E5)

### 12.1 Objetivo

Reproducir interactivamente los experimentos del informe con mallas más finas.

### 12.2 Controles

- **Control segmentado** de experimento: E1 · E2 · E3 · E4 · E5.
- **Modo de polvo en el barrido** (solo E1, E2, E5): *Lognormal (recomendado)* / *Fijo* / *Comparar ambos*.
- **Realizaciones** (100–2000) con valor por defecto por experimento.
- Caption con la nota del barrido.
- Desplegable "Fijo vs lognormal: ¿por qué cambia el outage?".

### 12.3 Vistas por experimento

| Exp. | Figura | Notas |
|---|---|---|
| **E1** | 3 paneles (BER, outage, SNR) vs β; 1 o 2 series (lognormal/fijo) | d = 9 m, FOV 90° |
| **E2** | 3 paneles vs d; una serie por β (0, 0.1, 0.2) × modo | Hasta 6 series en "comparar ambos" |
| **E3** | 2 paneles: outage con IC + referencia P_out = p_b; BER + referencia 0.5·p_b | + `st.info` explicando la BER |
| **E4** | 3 paneles con **SNR primero**; caso referencia y caso cerca de transición | Caption: "SNR baja ~1.6–1.8 dB" |
| **E5** | 2 mapas de calor (log₁₀ BER y outage) β × d con **contorno BER = 10⁻³** | "Comparar ambos" cae silenciosamente a lognormal (se avisa en caption) |

Botón CSV por experimento.

### 12.4 Fricciones

- **No reacciona a la barra lateral** (salvo semilla): el usuario mueve β en la barra lateral y nada cambia aquí. Es el mayor riesgo de confusión de la app.
- **E5 tarda varios segundos** (~4.5 s a 200 realizaciones, ~45 s a 2000) con solo un spinner genérico.
- E6 no está.
- Los nombres "E1…E5" son jerga del informe; el título ayuda ("E1 · BER y outage vs polvo") pero el control segmentado con 5 títulos largos ocupa mucho.
- No se puede marcar el escenario actual del usuario sobre el mapa E5 (sería muy útil: "¿dónde estoy en la región segura?").

### 12.5 Oportunidades

- Presentar Barridos como **"Experimentos del informe"** (lectura) separados de un **"Explorador de sensibilidad"** que sí use el escenario actual y permita elegir la variable a barrer.
- Mapa de región operativa (E5) como **vista estrella**, con el punto actual superpuesto.
- Botón explícito "Ejecutar" + barra de progreso para barridos caros; resultados precalculados como estado inicial.

---

## 13. Bloque K — Pestaña Comparación

### 13.1 Contenido

- Toggle **Mostrar Wi-Fi 5 GHz** (por defecto activo).
- Aviso amarillo permanente de limitaciones (§6.2).
- Figura de 2 paneles vs distancia: BER y outage; VLC (azul, círculos, sólido) y Wi-Fi (naranja, triángulos, discontinuo). Umbral y corte por FOV.
- Caption con el escenario y realizaciones.
- CSV (columnas Wi-Fi solo si está activo).

### 13.2 Fricciones

- Duplica casi exactamente las curvas de Enlace (mismos datos), solo añade Wi-Fi.
- El toggle no evita el cálculo de Wi-Fi (es solo visual).
- Faltan las métricas Wi-Fi en forma de KPI en el punto actual.

### 13.3 Oportunidades

- Integrar Wi-Fi como **capa opcional** en las curvas de Enlace en vez de pestaña propia.
- O bien una vista comparativa lado a lado con KPIs VLC vs Wi-Fi en el punto actual + nota de limitaciones compacta.

---

## 14. Bloque L — Pestaña Validación Monte Carlo

### 14.1 Objetivo

Demostrar que el código del detector OOK es correcto: la BER contada bit a bit coincide con la teoría Q(√SNR). **Valida la implementación, no el modelo físico** (lo dice el caption).

### 14.2 Contenido

- Select-slider **Bits por punto**: 100 000 / 1 000 000 / 3 000 000.
- Métrica **Semilla** (solo lectura; se cambia en la barra lateral).
- Escenario fijo: E1 (d = 9 m, FOV 90°) con β fijo en 7 valores (0.005…0.10).
- Figura: curva continua Q(√SNR) + rombos MC con barras de Wilson; hover con nº de errores e IC.
- Frase resumen: "**k de 7** puntos con la BER semianalítica dentro del IC 95 %… (se espera ~95 %)".
- Aviso si algún punto tiene < 100 errores.
- Tabla con β, SNR, BER analítica, BER MC, IC, errores, "Dentro del IC", "Errores suficientes".
- CSV.

### 14.3 Fricciones

- Público objetivo distinto (evaluador técnico) mezclado al mismo nivel que exploración.
- Semilla editable en otro lugar.
- A 3 M bits el cálculo es notablemente más lento sin feedback de progreso.

### 14.4 Oportunidades

- Agrupar Validación en una sección "Método / Rigor" junto con supuestos (`docs/assumptions.md`) y referencias.
- Resultado tipo "veredicto" visual (7/7 correctos) más destacado.

---

## 15. Bloque M — Sistema visual

### 15.1 Paletas (`theme.py`)

- **Categórica** (8 colores, orden fijo, versión clara/oscura, apta para daltonismo): azul `#2a78d6`, naranja `#eb6834`, verde `#1baf7a`, amarillo `#eda100`, rosa `#e87ba4`, verde oscuro `#008300`, violeta `#6250d6`, rojo `#e34948`.
  - Uso semántico de facto: azul = VLC / FOV / serie principal; naranja = Wi-Fi / serie 2; amarillo = LED.
- **Estado** (reservados, siempre con icono + texto): ok `#0ca30c` Cumple · warn `#fab219` Atención · bad `#d03b3b` No cumple.
- **Secuencial azul** (7 pasos) para mapas de calor.
- Polvo: marrón `#9c7a4f` (claro) / `#c9a67a` (oscuro).
- Tintas: `ink`, `ink_secondary`, `muted`, `grid`, `axis`, `surface` con variante oscura.

### 15.2 Estilo de figuras

Fondo transparente, fuente system-ui, título alineado a la izquierda, **leyenda horizontal debajo**, sin doble eje (regla explícita), eje BER logarítmico con marcas 10⁻¹², 10⁻⁹, 10⁻⁶, 10⁻³, 1 en superíndice. Barra Plotly sin logo ni lazo; cámara exporta PNG ×2.

### 15.3 Modo oscuro

Detectado desde el tema de Streamlit (`st.context.theme.type`); cambia paletas y tintas.

### 15.4 Modo presentación

- Fuente 13 → 18 px en figuras; líneas 2 → 3; marcadores 8 → 10; alturas ×1.15.
- CSS: textos 1.15 rem, KPI 2.9 rem, títulos h1 3 rem, pestañas 1.25 rem.
- Oculta: caption del subtítulo, notas `info`, controles secundarios, σ_ln, captions explicativos.

### 15.5 Tarjeta KPI

HTML propio (`kpi_card`): borde izquierdo 8 px del color de estado, radio 12 px, valor 2 rem tabular, etiqueta, subtexto, línea de estado.

### 15.6 Implicaciones

- Ya existe un **mini design system** (tokens de color, estado triple, reglas de gráficos). Un rediseño debería formalizarlo (tokens CSS, componentes) en lugar de rehacerlo.
- El "modo presentación" es en realidad un **segundo modo de producto** (narrativo, para proyector). Podría convertirse en un modo guiado paso a paso basado en el guion de 5 minutos del README.
- Emojis como iconos (bombilla, fábrica, antena, gráfico, satélite, marca de verificación, micrófono, flechas) — funcionales pero inconsistentes; un set de iconos propio mejoraría el acabado.

---

## 16. Bloque N — Validación de entradas y mensajes

### 16.1 Dos capas

1. **Dura** (`SimConfig.validate`): rangos físicos; si falla ⇒ `Issue("error", …)` ⇒ la app se detiene (`st.stop`).
2. **Blanda** (`validate_params`): avisos y notas pedagógicas.

### 16.2 Presentación actual

- `error` y `warning`: cajas arriba de las pestañas, siempre visibles.
- `info`: agrupadas en un desplegable "Notas sobre el escenario actual (n)", ocultas en presentación.
- Además, Enlace y Barridos repiten algunas notas localmente.

### 16.3 Fricciones

- Un error borra todas las pestañas (pérdida de contexto).
- Los mensajes están desacoplados del control que los causa (el aviso de FOV aparece arriba, el control está en la barra lateral).
- Mensajes duplicados (bloqueo explicado en 3 sitios).

### 16.4 Oportunidades

- Validación **en línea junto al control** + resumen global compacto.
- Clasificar notas por tipo: "límite físico", "comportamiento del modelo", "precisión estadística".

---

## 17. Bloque O — Exportación

| Qué | Dónde | Formato |
|---|---|---|
| Configuración completa | Barra lateral | YAML (cargable con `load_config`) — deshabilitado si hay error |
| Datos de cada vista | Botón en cada pestaña | CSV UTF-8 con BOM (Excel) |
| Gráficos | Icono de cámara de la barra Plotly (affordance poco visible; se explica en el tooltip del botón CSV) | PNG escala 2 |

**Oportunidades:** importar YAML; exportar un "informe del escenario" (KPIs + figuras); enlace compartible con parámetros en la URL.

---

## 18. Bloque P — Material complementario

### 18.1 `docs/assumptions.md`
Supuestos etiquetados **[B]** bibliografía, **[S]** supuesto, **[D]** decisión; 6 limitaciones declaradas; **5 recomendaciones para la industria** (limitar alcance por luminaria en zonas con polvo, diversidad espacial contra bloqueo, compromiso FOV vs luz ambiental, gestión térmica secundaria, mantenimiento de ópticas). *No aparecen en la app* — contenido valioso para una sección "Conclusiones".

### 18.2 `docs/references.md`
16 referencias (R1–R16) con su uso en el modelo.

### 18.3 `docs/presentacion/guion_y_preguntas.md`
Plan de tiempos (15 y 10 min), guion completo, guion de demo (3:40), checklist, banco de preguntas (fundamentos, entorno, resultados, validación, comparación), rúbrica.

### 18.4 Guion de demo de 5 minutos (README)
Referencia E0 → enlace limpio → polvo lognormal vs fijo → bloqueo → barridos E1/E5 → comparación y validación → cierre. **Este guion es de facto el "user journey" principal** y la nueva UI debería poder recorrerlo sin fricción (idealmente como modo guiado).

### 18.5 `notebooks/demo.ipynb`
Resumen E0–E6 desde CSV, explorador `explore_vlc(...)` con ipywidgets, galería de figuras, recomendaciones.

### 18.6 Tests (38)
`test_app_core` (19: params, presets, geometría, datos), `test_channel` (4), `test_config` (2), `test_environment` (3), `test_metrics` (4), `test_receiver` (3), `test_transmitter` (3). Garantizan que la lógica de `app/core` sobrevive a un rediseño de componentes.

---

## 19. Usuarios, tareas y flujos

### 19.1 Perfiles

| Perfil | Objetivo | Necesita |
|---|---|---|
| **Presentador** (estudiante) | Demo en vivo de 5 min ante evaluadores | Transiciones rápidas, legibilidad en proyector, resultados en caché, cero errores |
| **Evaluador / docente** | Entender y cuestionar el modelo | Supuestos visibles, validación, IC, trazabilidad de parámetros |
| **Explorador técnico** (ingeniero de planta hipotético) | "¿Dónde pongo luminarias? ¿Cuánto polvo tolero?" | Región operativa, margen, recomendaciones |

### 19.2 Tareas principales

1. Ver el escenario de referencia y entender la geometría.
2. Añadir un factor (polvo, bloqueo, calor) y ver el impacto en BER/outage.
3. Entender por qué fijo vs lognormal cambia el outage.
4. Encontrar la distancia máxima segura para un nivel de polvo.
5. Comparar con Wi-Fi.
6. Verificar que el simulador es correcto.
7. Exportar datos/figuras para el informe.

### 19.3 Mapa tarea → ubicación actual

| Tarea | Hoy | Pasos / fricción |
|---|---|---|
| 1 | Escenario | Bien |
| 2 | Barra lateral + Enlace | Hay que alternar entre pestañas para ver causa (escena) y efecto (KPI) |
| 3 | Barra lateral (modo) + Enlace + desplegable en Barridos | Explicación repartida |
| 4 | Barridos → E5 | No muestra el punto actual; parámetros del usuario ignorados |
| 5 | Comparación | Duplica Enlace |
| 6 | Validación | Bien, pero semilla en otro lugar |
| 7 | Botones en cada pestaña + icono de cámara | PNG poco descubrible |

---

## 20. Rendimiento y presupuesto de latencia

Medido en este equipo (sin caché):

| Operación | Tamaño | Tiempo |
|---|---|---|
| Punto actual (Enlace) | 1 × 1000 realizaciones | ~0.1 s |
| Curva vs distancia (+ Wi-Fi) | 15 × 300 | ~0.35 s |
| Barrido E5 | 304 × 200 | ~4.6 s |
| E5 a 2000 realizaciones | 304 × 2000 | ~45 s (extrapolado) |
| Escenario | geometría determinista | instantáneo |

**Reglas de diseño derivadas:**
- < 0.5 s: reacción en vivo al mover controles (Escenario, Enlace).
- 0.5–5 s: indicador de carga localizado, mantener el resultado anterior visible (no vaciar).
- > 5 s: acción explícita ("Ejecutar barrido"), progreso, posibilidad de cancelar, y resultados precalculados (`results/data/*.csv`) como estado por defecto.
- La caché (256 entradas por config) hace instantáneo volver a escenarios ya vistos; la UI podría indicarlo ("en caché").

---

## 21. Diagnóstico UX consolidado y propuesta

### 21.1 Fortalezas que conservar

1. Separación física / UI muy limpia; `core` testeado.
2. Paleta accesible y estado con **color + icono + texto**.
3. Reglas de gráficos sólidas (sin doble eje, BER log con piso, IC siempre que hay outage, umbral rotulado).
4. Contenido pedagógico excelente (tooltips, explicaciones de comportamientos contraintuitivos).
5. Modo presentación y ejecución perezosa por pestaña.

### 21.2 Problemas priorizados

| # | Problema | Impacto | Bloques |
|---|---|---|---|
| 1 | **Alcance de los controles ambiguo** (Barridos/Validación ignoran la barra lateral) | Alto: conclusiones erróneas en demo | G, J, L |
| 2 | **Causa y efecto separados** en pestañas distintas (Escenario vs Enlace) | Alto: el usuario no ve el impacto mientras mueve | H, I |
| 3 | **Cambiar de preset sobrescribe sin aviso**; sin "modificado"/deshacer | Medio | A, F, G |
| 4 | **Operaciones lentas sin control** (E5, MC 3M bits) | Medio | J, L |
| 5 | **Comparación duplica Enlace** | Medio | I, K |
| 6 | Errores ⇒ `st.stop()` vacía la app; mensajes lejos del control | Medio | N |
| 7 | E6 (desglose por factor) y recomendaciones **ausentes** | Medio (narrativa) | E, P |
| 8 | Rango de β sobredimensionado, modo Beta confuso, doble control d/x | Bajo-medio | G |
| 9 | Exportación PNG poco descubrible; sin importar YAML | Bajo | O |
| 10 | Tooltips de KPI vía `title` (no accesibles en táctil/teclado); layout de 4–5 columnas no responsive | Bajo | I, M |

### 21.3 Propuesta de arquitectura de información

```
┌───────────────────────────────────────────────────────────────────────┐
│ Barra superior: [Escenario de partida: E0 | modificado | restablecer]  [Presentar]  [Exportar] │
├───────────────┬───────────────────────────────────────────────────────┤
│ Panel de      │  1. EXPLORAR (actual Escenario + Enlace + Comparación)  │
│ escenario     │     ┌ Escena lateral (receptor arrastrable) ┐ ┌ KPIs: margen, BER, outage, P_r ┐ │
│ (afecta a 1)  │     └──────────────────────────────────────┘ └─────────────────────────────────┘ │
│  Entorno      │     Curvas vs distancia  [+ capa Wi-Fi]   Cascada de pérdidas (dB)          │
│  Posición     │                                                       │
│  Hardware     │  2. REGIÓN OPERATIVA (E5 con punto actual + E2)         │
│  Simulación   │  3. EXPERIMENTOS DEL INFORME (E1–E6, resultados precalc. │
│               │     + "Ejecutar de nuevo" con progreso)                │
│               │  4. MÉTODO Y RIGOR (Validación MC, supuestos, refs)     │
│               │  5. CONCLUSIONES (recomendaciones industriales)         │
└───────────────┴───────────────────────────────────────────────────────┘
```

Principios:
- **Señalar explícitamente el alcance**: el panel de escenario se atenúa o muestra "No aplica: este experimento usa su propia configuración" en las secciones 3–4.
- **Causa + efecto en la misma pantalla** (sección Explorar).
- **Resultados del informe precargados** para la demo (sin esperas).
- **Modo presentación = recorrido guiado** de los 7 pasos del guion, con estados predefinidos por paso.
- **Insights contextuales unificados**: un componente único para los tres comportamientos contraintuitivos (FOV, polvo fijo, bloqueo), mostrado junto al dato afectado.

### 21.4 Métricas de éxito sugeridas para el rediseño

- Recorrer el guion de 5 min sin cambiar de vista más de 4 veces.
- 0 casos en que el usuario cambie un parámetro y mire una vista que no le afecta sin aviso.
- Tiempo hasta "ver mi punto en la región segura" < 10 s.

---

## 22. Anexos

### 22.1 Glosario

| Término | Significado |
|---|---|
| VLC | Visible Light Communication — datos por modulación de luz LED |
| OOK-NRZ | On-Off Keying sin retorno a cero: luz encendida = 1, apagada = 0 |
| LOS | Line of Sight — trayecto directo LED → receptor |
| Lambertiano | Patrón de emisión del LED ∝ cosᵐ(φ) |
| φ | Ángulo de emisión (respecto a la normal del LED) |
| ψ | Ángulo de incidencia (respecto a la normal del receptor) |
| FOV | Field of View: semiángulo máximo que acepta el receptor |
| Φ½ | Semiángulo de media potencia del LED (60°) |
| β | Coeficiente de extinción por polvo (m⁻¹); 0 = aire limpio, 0.2 = moderado |
| σ_ln | Dispersión del logaritmo de β (modo lognormal) |
| p_b | Probabilidad de bloqueo de la LOS |
| T_a / T_j | Temperatura ambiente / de unión del LED |
| P_t / P_r | Potencia óptica transmitida / recibida |
| I_bg | Fotocorriente de luz ambiental (origina ruido shot) |
| SNR | Relación señal/ruido eléctrica |
| γ_th | SNR mínima para BER = 10⁻³ (≈ 9.8 dB) |
| BER | Bit Error Rate |
| Outage | P(SNR < γ_th) |
| IC de Wilson | Intervalo de confianza 95 % para proporciones |
| Realización | Una muestra aleatoria del entorno (β, bloqueo) |
| Monte Carlo bit a bit | Simular bits reales con ruido y contar errores |

### 22.2 Inventario de controles de la UI

| Control | Ubicación | Tipo | Rango / opciones | Defecto (E0) | Visible en presentación |
|---|---|---|---|---|---|
| Modo presentación | Sidebar | toggle | on/off | off | sí |
| Experimento (preset) | Sidebar | select | E0–E6 | E0 | sí |
| Restablecer a E0 | Sidebar | botón | — | — | sí |
| Modo de polvo | Sidebar | radio | Fijo/Lognormal/Beta | Fijo | sí |
| β medio | Sidebar | slider | 0–1.5, paso 0.005 | 0 | sí (si no Beta) |
| σ_ln | Sidebar | slider | 0–1, paso 0.05 | 0.35 | no (solo Lognormal) |
| β máximo | Sidebar | slider | 0.05–3.0, paso 0.05 | 1.5 | sí (solo Beta) |
| p_b | Sidebar | slider | 0–1, paso 0.01 | 0 | sí |
| T_a | Sidebar | slider | −10–85 °C, paso 1 | 25 | sí |
| FOV | Sidebar | slider | 10–90°, paso 1 | 60 | sí |
| Posición del receptor | Sidebar | radio | Distancia d / Desplazamiento | Distancia d | sí |
| d | Sidebar | slider | 4–10.77 m, paso 0.05 | 4 | sí |
| x | Sidebar | slider | 0–10 m, paso 0.01 | 0 | sí |
| P_t | Sidebar › desplegable | slider | 0.1–5 W | 1 | no |
| I_bg | Sidebar › desplegable | slider | 0–10 mA | 1 | no |
| Realizaciones | Sidebar › desplegable | select-slider | 100/200/500/1000/2000/5000 | 1000 | no |
| Semilla | Sidebar › desplegable | número | 0–2³¹−1 | 42 | no |
| Exportar YAML | Sidebar | descarga | — | — | sí |
| Mostrar Wi-Fi | Comparación | toggle | on/off | on | sí |
| Experimento | Barridos | segmentado | E1–E5 | E1 | sí |
| Modo de polvo en barrido | Barridos (E1, E2, E5) | radio | Lognormal/Fijo/Comparar | Lognormal | sí |
| Realizaciones (barrido) | Barridos | select-slider | 100–2000 | según exp. | sí |
| Bits por punto | Validación | select-slider | 100k / 1M / 3M | 1M | sí |
| CSV | Cada pestaña | descarga | — | — | sí |

### 22.3 Catálogo de mensajes de validación

| Nivel | Condición | Mensaje (resumen) |
|---|---|---|
| error | `SimConfig.validate` falla | "Configuración inválida: …" (detiene la app) |
| warning | x > mitad de la nave | Receptor fuera de la nave dibujada |
| warning | ψ > FOV | LED fuera del campo de visión; P_r = 0, BER = 0.5. Aumenta FOV o acerca el receptor |
| info | Φ½ < ψ ≤ FOV | Fuera del cono de media potencia |
| warning | β > 1 (no Beta) | β extremo; los experimentos usan ≤ 0.5 |
| info | polvo fijo y β > 0 | Outage solo 0 o 1; usa lognormal/beta |
| info | lognormal con σ = 0 | Equivale a fijo |
| info | p_b > 0 | BER ≈ 0.5·p_b por construcción; mira el outage |
| info | T_a fuera de 25–70 | Fuera del rango de E4; modelo orientativo |
| info | realizaciones < 200 | IC ancho; usa ≥ 500 |
| info | FOV ≠ 60 con escalado | I_bg efectiva = … mA |
| error (escena) | ψ > FOV | "(emoji de prohibido) El rayo llega con ψ = … > FOV …" |
| warning (validación) | < 100 errores MC | IC ancho; aumenta bits |

### 22.4 Columnas del DataFrame de resultados

| Columna | Descripción |
|---|---|
| `experiment` | Nombre del experimento |
| `distance_m`, `lateral_offset_m`, `fov_deg` | Geometría del punto |
| `dust_model`, `beta_per_m`, `beta_sampled_mean` | Polvo configurado y muestreado |
| `p_b`, `blocked_frac` | Bloqueo configurado y observado |
| `t_a_c`, `t_j_c` | Temperaturas |
| `p_r_w_mean` | Potencia recibida media (W) |
| `snr_lin_mean`, `snr_db_mean` | SNR media |
| `ber_mean`, `ber_std` | BER analítica media y desviación |
| `outage_prob`, `outage_ci_low`, `outage_ci_high` | Outage con IC 95 % |
| `ber_mc`, `mc_errors`, `ber_mc_ci_low/high` | Solo con `run_mc` |
| `wifi_path_loss_db`, `wifi_snr_db_mean`, `wifi_ber_mean`, `wifi_outage_prob`, `wifi_outage_ci_low/high` | Solo con Wi-Fi activo |
| `seed`, `git_hash` | Trazabilidad |

### 22.5 Cómo ejecutar

```powershell
python -m pip install -r requirements.txt
```

```powershell
python -m streamlit run app/app.py
```

```powershell
python run_all.py
```

```powershell
python -m pytest -v
```
