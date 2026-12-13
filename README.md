# Simulador de Enlace VLC en Nave Industrial con Polvo

Proyecto 2 – Comunicaciones por luz visible para industrias inteligentes.

## Descripción

Simulador modular en Python para evaluar la eficiencia (**BER**) y confiabilidad (**probabilidad de interrupción / outage**) de un enlace VLC OOK-NRZ a 1 Mb/s en una nave industrial afectada por:
- Pérdida geométrica Lambertiana (LOS)
- Extinción por polvo en suspensión (Beer-Lambert)
- Bloqueo aleatorio de la línea de vista (Bernoulli)
- Degradación térmica del LED y ruido térmico del receptor
- Comparación parcial opcional con un enlace Wi-Fi de 5 GHz

## Instalación

```powershell
python -m pip install -r requirements.txt
```

## Ejecución de pruebas y experimentos

```bash
python -m pytest -v
python run_all.py
```

Los resultados en CSV se guardan en `results/data/` y las figuras en `results/figures/`.

## Aplicación interactiva (Streamlit)

Aplicación local para explorar el enlace y hacer la demostración en vivo. No necesita internet ni cuentas: todo se calcula en tu equipo con los módulos de `src/vlc/` (la app no duplica la física).

### Instalación y lanzamiento (Windows / PowerShell)

```powershell
python -m pip install -r requirements.txt
```

```powershell
python -m streamlit run app/app.py
```

Se abre en el navegador en `http://localhost:8501`. Para detenerla, `Ctrl+C` en la terminal.

### Barra lateral

- **Modo presentación**: agranda fuentes y gráficos y oculta los controles secundarios (P_t, I_bg, realizaciones, semilla y σ_ln).
- **Experimento (preset)**: carga los valores de `config/experiments/e0..e6`. **Restablecer a referencia (E0)** vuelve al punto de partida.
- **Polvo**: β medio y modo (*fijo*, *lognormal* o *beta*). **Bloqueo** p_b, **temperatura** T_a, **FOV**, **distancia d** o **desplazamiento lateral**.
- **Transmisor, ruido y simulación** (desplegable): P_t, I_bg, realizaciones por punto y semilla.
- **Exportar configuración (YAML)**: archivo completo, cargable con `vlc.config.load_config()`.
- Los rangos se validan en vivo: los problemas aparecen como avisos claros (por ejemplo, receptor fuera del FOV) y las notas del escenario (bloqueo, polvo fijo, I_bg escalada) en un desplegable.

### Pestañas

1. **Escenario**: vista lateral y superior de la nave con el LED, su cono de media potencia, el FOV del receptor, el rayo (verde si se detecta, rojo discontinuo si sale del FOV), el polvo (densidad y opacidad crecen con β) y el obstáculo móvil (opacidad según p_b). Se actualiza al mover cualquier control; al pasar el cursor por el rayo se ven d, φ y ψ.
2. **Enlace**: tarjetas con SNR, BER, probabilidad de interrupción (con IC 95 %) y potencia recibida, con color, icono y texto de estado según BER ≤ 10⁻³. Debajo, BER, outage y SNR contra distancia con el punto actual marcado y la distancia de corte por FOV. Un desplegable explica por qué la referencia E0 cambia con el FOV.
3. **Barridos**: reproduce E1–E5 con los puntos concentrados en la zona informativa (E1: β de 0 a 0.2 m⁻¹, denso entre 0 y 0.06; E5: β de 0 a 0.3 × d de 4.5 a 9 m). Por defecto usa polvo lognormal y permite compararlo con el fijo. La SNR no se dibuja donde la BER está saturada en 0.5. Los resultados quedan en caché.
4. **Comparación**: VLC (escenario actual) vs Wi-Fi 5 GHz (activable), con el aviso de limitaciones del modelo RF (sin EMI industrial ni multitrayecto).
5. **Validación**: BER Monte Carlo bit a bit vs BER semianalítica Q(√SNR), con intervalos de Wilson, número de errores por punto y semilla visible.

**Exportar**: cada pestaña tiene un botón **Datos (CSV)**. Para guardar un gráfico en **PNG** de alta resolución, usa el icono de cámara 📷 de la barra del gráfico.

### Estructura de la app

```
app/
  app.py            # orquestación: estado, barra lateral y pestañas (sin física)
  state.py          # session_state, presets y restablecer
  cache.py          # vlc.simulation.run memorizado con st.cache_data
  core/             # lógica pura y testeable: params, presets, geometry, data
  components/       # sidebar, scene, link, sweeps, comparison, validation, theme, export
```

