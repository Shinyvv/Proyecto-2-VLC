# Fase 4: Explorar

Explorar ya funciona de punta a punta: controles a la izquierda, escena 3D en el centro y resultados a la derecha. A 1366 × 768 en Chrome no hay scroll de página: barra de 44 px más cuerpo de 562 px, con columnas de 260 px, la escena y 340 px. Se arranca igual que en la fase 3 (`npm run dev` o `npm run demo` desde `interfaz/`).

## Lo que ya funciona

- **Escenario de partida.** Se puede elegir entre E0 · Referencia y E6 · Combinado (P14). Con cambios pendientes, un diálogo pide confirmación antes de cargar otro escenario, porque se pierden los cambios y el historial. La insignia "Modificado" lista los cambios en su tooltip (por ejemplo, "β: 0.000 m⁻¹ a 0.200 m⁻¹").
- **Controles.** Están agrupados en un acordeón: Entorno, Posición, Hardware y Simulación.
  - β usa escala de raíz cuadrada (P24): la mitad del recorrido cubre de 0 a 0.125 m⁻¹. Lleva marcas en 0.05, 0.1, 0.2, 0.3 y 0.5, una casilla para el valor exacto y un rango ampliado hasta 1.5 m⁻¹.
  - Cada aviso aparece debajo de su control, con icono y color, y la cabecera del panel los resume ("1 error · 2 notas").
  - "Exportar configuración (YAML)" descarga la configuración del motor.
- **Escena 3D.** Muestra la nave esquemática, el LED con su cono (ámbar al 18 %, F1), el FOV del receptor, el rayo directo (discontinuo fuera del FOV), el polvo, el obstáculo y el carril con marcas cada 2 m y el límite del FOV.
  - El receptor se arrastra con el ratón por el carril.
  - Con la escena enfocada, las flechas lo mueven 0.05 m de distancia (con Mayúsculas, 0.25 m).
  - Hay tres vistas de cámara con una transición de 400 ms (P5), un menú de capas y una línea de ayuda.
  - Solo se pinta cuando algo cambia, con DPR 1 y sin sombras.
- **Resultados: pestaña Enlace.**
  - Tarjetas de outage (con IC 95 % y estado), BER media (frente al objetivo de 10⁻³ y con estado), SNR media (frente a γth), margen nominal y potencia recibida en W y dBm.
  - Las tarjetas de comportamiento (polvo fijo, bloqueo, FOV) van justo debajo de la fila que explican, y sus avisos no se repiten junto a los controles.
  - Un gráfico de detalle a la vez (F3): cascada de pérdidas, reparto del ruido o histograma de la SNR.
- **Resultados: pestaña Curvas.**
  - BER (escala log con piso 10⁻¹²), outage con banda IC y SNR media frente a la distancia, con eje x compartido de 4 a 10.77 m.
  - Muestran los umbrales, el límite del FOV, la distancia máxima segura y la posición del receptor.
  - "Ampliar" abre las tres curvas en un diálogo más ancho.
- **CSV y PNG en todos los gráficos** (P4). El CSV sale de la API con los nombres originales; el PNG es la imagen del gráfico a doble resolución, sin los botones.
- **Indicador principal** (P6). En la barra, "Enlace: cumple / atención / no cumple" con "Outage x · BER y".
- **Deshacer, rehacer y restablecer.** Se puede usar con botones o con Ctrl+Z y Ctrl+Y (o Ctrl+Mayús+Z).
  - Un arrastre completo, del deslizador o del receptor, cuenta como un solo paso.
  - La cámara, las capas y los paneles no entran en el historial.
  - Cargar un escenario vacía el historial.
- **Comparar A/B.** "Fijar como A" guarda el estado actual. A partir de ahí:
  - Cada tarjeta muestra A y B con una flecha de mejora o empeora.
  - Las curvas de A se dibujan grises y discontinuas.
  - En la escena aparece un receptor fantasma en la posición de A.
- **Parámetros no válidos.** Se dibuja el último estado válido al 50 % con la franja "Mostrando el último estado válido. Corrige: …", y el error aparece también debajo del control. "Fijar como A" y "Exportar" se deshabilitan.
- **Paneles plegables.** Los dos paneles se pliegan a una columna de 40 px con iconos que abren cada grupo o pestaña.
- **Cálculo en vivo.** Las peticiones salen como mucho cada 150 ms y se cancela la anterior. Durante un arrastre se usan como mucho 1000 realizaciones (P11). Las curvas y la geometría no dependen de la distancia, así que arrastrar no las vuelve a pedir.
- **Al volver a Explorar** desde otra sección se conserva el estado: parámetros, A, cámara y capas.

## Estructura nueva

```
interfaz/src/
  explorar/
    parametros.ts            rangos, escala de β, cambios respecto del escenario
    almacen.ts               Zustand + zundo: parámetros, historial, A/B, cámara, capas
    consultas.ts             punto (estrangulado), validación, geometría y curvas
    datos.ts                 contexto con los datos derivados (useDatos)
    ProveedorDatos.tsx       calcula esos datos y guarda el último estado válido
    comparacion.ts           dirección y valoración de B frente a A
    BarraExplorar.tsx        escenario, historial, cámara, capas, A/B e indicador
    PanelResultados.tsx      pestañas Enlace y Curvas
    TarjetaKpi.tsx, TarjetaComportamiento.tsx
    controles/               panel izquierdo, deslizadores, β, avisos por campo
    escena/                  escena 3D y capa de etiquetas
    graficos/                detalle (pérdidas, ruido, SNR) y curvas
  componentes/estado/        etiqueta de estado con icono y texto, avisos con **negrita**
  componentes/graficos/      marco de gráfico (CSV, PNG), tooltip, ejes y referencias
  lib/descargas.ts           CSV/YAML desde la API y PNG con html-to-image
```

Componentes de shadcn añadidos: Accordion, AlertDialog, Chart, Collapsible, Dialog, DropdownMenu, Input, Label, ScrollArea, Select, Slider, Switch, Tabs, Toggle y ToggleGroup.

## Componentes propios y por qué

| Componente | Por qué no basta shadcn |
|---|---|
| `TarjetaKpi` | shadcn no tiene tarjeta de métrica con estado, IC y comparación A/B. Se monta sobre `Card` |
| `TarjetaComportamiento` | Un único componente para los tres casos (criterio de aceptación). Se monta sobre `Alert` y `Collapsible` |
| `ControlBeta` | El `Slider` de shadcn es lineal y P24 pide escala de raíz cuadrada. Se monta sobre `Slider`, `Input` y `Switch` |
| `EtiquetaEstado` | El estado siempre lleva icono y texto, nunca solo color. `Badge` no codifica esos tres estados |
| `MarcoGrafico` y `CajaTooltip` | Título, CSV y PNG iguales en todos los gráficos. El tooltip de shadcn formatea con `toLocaleString` y aquí hacen falta superíndices y unidades (1.2·10⁻⁴, −23.1 dBm) |
| `Escena3D` y su capa de etiquetas | La escena no existe en shadcn. Las etiquetas son una capa DOM propia (detalle abajo) |

## Decisiones técnicas de esta fase

Ninguna cambia algo aprobado, pero conviene que las revises.

| Tema | Decisión | Motivo |
|---|---|---|
| Nombres cortos | E0 · Referencia, E6 · Combinado | Caben en el selector de 168 px; la descripción completa sigue en la API |
| A/B en las tarjetas | A en una línea pequeña y B debajo en grande | Con 154 px por tarjeta, A y B lado a lado se cortaban |
| IC del outage | "IC [0.000, 0.004]"; el 95 % va en el tooltip | "IC 95 % [...]" no cabe en la tarjeta |
| Cascada de pérdidas | Valores en un eje a la derecha y dominio en múltiplos de 10 dB | Las etiquetas pegadas a las barras se solapaban en 340 px |
| Histograma de SNR sin dispersión | Con β fijo y sin bloqueo, todas las realizaciones dan la misma SNR; en lugar de una barra de un píxel se explica en texto, con su diferencia frente a γth | Más claro que un histograma vacío |
| Flechas en la escena | Pasos de 0.05 m de distancia (con Mayúsculas, 0.25 m) | Con un paso lateral fijo, junto al LED la distancia apenas cambia y, al redondearla a 0.01 m, el receptor no se movía |
| Línea del receptor en las curvas | Sigue al último punto calculado, no a cada movimiento | Redibujar tres gráficos en cada fotograma de un arrastre era el mayor coste de render |
| Etiquetas de la escena | Capa DOM propia proyectada en cada fotograma, en lugar de `<Html>` de drei | drei crea una raíz de React por etiqueta. En desarrollo (StrictMode) la crea y la desmonta sobre el mismo elemento, y el desmontaje diferido dejaba la etiqueta del LED en blanco. Además ahorra 9 raíces de React |
| `ScrollArea` | Contenido en `block` en lugar de `table` | Radix envuelve el contenido en `display: table`, que lo dejaba crecer más que el panel (385 px en 339) |
| Errores del motor | `SimConfig.validate` dice "beta_per_m debe ser >= 0"; la API lo traduce ("β no puede ser negativo.") y lo asocia a su campo (`servidor/campos.py`) | Así se ve debajo del control y no sale el nombre interno. La física no cambia |
| Recarga del servidor | `timeout_graceful_shutdown` de 2 s con `--recarga` | Las conexiones que deja abiertas el proxy de Vite retrasaban la recarga |
| Aviso de tamaño de Vite | Límite en 1100 kB | La escena 3D va en un fragmento propio de unos 960 kB que solo se carga en Explorar, y la app es local |

## Pruebas

| Dónde | Pruebas | Qué cubren |
|---|---|---|
| `interfaz/src/explorar/explorar.test.ts` | 13 | Redondeo al paso, escala de β, distancia y desplazamiento, cambios, deshacer y rehacer, un arrastre como un solo paso (y sin paso si vuelve al inicio), restablecer, A/B (copia y valoración), cámara y capas fuera del historial |
| `tests/test_api.py` | +1 | Los errores del motor llegan a su campo y en español (β, p_b, FOV, P_t, I_bg) |

En total: 263 en Vitest y 83 en pytest. Las 44 originales siguen sin cambios.

## Verificado en el navegador (1366 × 650)

- **Sin scroll de página.** `main` mide 606 px, igual que su contenido, y las columnas miden 260, 766 y 340 px. Nada se desborda en los paneles.
- **Recorrido funcional completo:**
  - Arrastrar el receptor y deshacerlo en un paso.
  - Rehacer, fijar A y comparar.
  - Curvas con tooltip, "Ampliar" y el diálogo de cambio de escenario.
  - E6 con sus dos tarjetas de comportamiento.
  - Vistas de cámara, capas y paneles plegados.
  - β negativo: franja, error junto al control y último estado válido.
  - β = 2: aviso sin error.
- **Rendimiento en la build de producción** (este PC). 30 pulsaciones de flecha seguidas no generan ninguna tarea larga (más de 50 ms) del hilo principal, ni con la pestaña Enlace ni con Curvas. Antes de memorizar gráficos y escena, en desarrollo, cada pulsación costaba entre 55 y 205 ms. El punto tarda 75 a 100 ms en la API (E0, 1000 realizaciones).
- **Consola en producción.** Solo el aviso "THREE.Clock: This module has been deprecated", que viene de React Three Fiber 9.8 y no afecta.

## Limitaciones conocidas

- **Recarga en caliente del servidor.** Cuando el servidor lo lanza el panel de vista previa de Claude (Windows sin consola), uvicorn tarda en recargar, porque reinicia con una señal CTRL_C que llega tarde. En una terminal normal no debería pasar. Si la API no recoge un cambio, basta con reiniciar `npm run dev`.
- **β tecleado por encima de 1.5.** El deslizador se queda al final del recorrido; el valor se calcula y el aviso de β extremo lo explica.

## Pendiente de ti: prueba de fluidez en el ThinkPad (R8)

1. En este PC: `npm run build` dentro de `interfaz/`.
2. Copia el proyecto con `interfaz/dist` al ThinkPad, ejecuta `pip install -r requirements.txt` y luego `python -m servidor`.
3. Abre Chrome a pantalla completa en http://127.0.0.1:8000/explorar y prueba:
   - Arrastrar el receptor de un extremo a otro.
   - Arrastrar β y el FOV.
   - Girar la cámara con el ratón.
   - Cambiar de vista.
   - Abrir la pestaña Curvas y repetir el arrastre.
4. Me interesa saber si notas tirones al arrastrar y cuánto tarda en actualizarse el resultado tras soltar. La nota al pie de la escena da el tiempo de cálculo de cada punto.
