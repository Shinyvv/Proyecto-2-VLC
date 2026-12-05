# Fase 3: base del front

El proyecto vive ahora en `C:\dev\VLC`, fuera de OneDrive. La copia de OneDrive se dejó intacta y se puede borrar.

## Cómo arrancarlo

Desarrollo, desde la carpeta `interfaz/`:

```
npm install            # una vez
npm run dev            # API (8000, con recarga) y Vite (5173) a la vez; abrir http://localhost:5173
```

Demo con un solo proceso, sin Node durante la presentación:

```
npm run demo           # compila el front y arranca python -m servidor; abrir http://127.0.0.1:8000
```

En el ThinkPad (Python 3.10 o superior con internet; decisión P23) bastan `pip install -r requirements.txt`, la carpeta `interfaz/dist` compilada en este PC y `python -m servidor`. Node no hace falta allí. El empaquetado se cierra en la fase 8.

Otros comandos de `interfaz/`:

| Comando | Qué hace |
|---|---|
| `npm test` | Vitest: formato, geometría frente al contrato y tokens |
| `npm run lint` | oxlint (excluye los componentes generados por shadcn) |
| `npm run build` | Comprobación de tipos y compilación en `dist/` |
| `npm run api:tipos` | Regenera `src/api/openapi.json` y `src/api/esquema.d.ts` desde la API |

## Estructura

```
interfaz/
  index.html                 lang="es", class="dark"
  vite.config.ts             alias @/, Tailwind, proxy /api -> 127.0.0.1:8000, Vitest
  components.json            shadcn: base Radix, estilo nova, alias en español
  src/
    main.tsx                 TanStack Query, Tooltip y enrutador
    rutas.tsx                rutas con carga diferida; los errores se pintan dentro del marco
    index.css                tokens del tema oscuro (fase 1, sección 2) como variables shadcn
    tema/tokens.ts           los mismos tokens para la escena 3D y Plotly
    api/                     cliente tipado (openapi-fetch), consultas y esquema generado
    lib/formato.ts           formato numérico (10⁻³, −23.1 dBm, < 10⁻¹²)
    lib/geometria.ts         geometría del enlace portada de Python
    lib/factores.ts          etiqueta y color de cada factor
    componentes/marco/       navegación de 44 px y aviso de API no disponible
    componentes/ui/          componentes de shadcn (generados, sin renombrar)
    paginas/                 una por sección; provisionales hasta su fase
```

## Lo que ya funciona

- **Navegación.** Barra de 44 px en una sola línea a 1366 px, con la sección activa marcada en `--accent`. "Presentar" está deshabilitado y su tooltip indica que se activa en la fase 7.
- **Rutas.** `/`, `/explorar`, `/region`, `/experimentos`, `/experimentos/:clave` (admite mayúsculas y minúsculas, por ejemplo `/experimentos/wifi`), `/metodo`, `/conclusiones` y una página para rutas desconocidas. Cada sección se descarga solo al visitarla.
- **API no disponible.** Aparece una franja bajo la navegación con "Reintentar", y se vuelve a probar cada 5 s. La página no se vacía. Al volver la API, se repiten solas las consultas que fallaron.
- **Experimentos.** El índice y la ficha provisionales leen `/api/experimentos`. Prueban de extremo a extremo el cliente tipado, con un esqueleto de carga mientras llegan los datos.
- **Fuentes.** Geist Sans y Geist Mono van empaquetadas en el compilado y no se pide nada a internet.
- **Accesibilidad.** Toda la barra se recorre con el teclado, con un anillo de foco visible.

## Decisiones técnicas de esta fase

Ninguna cambia algo aprobado. Las anoto para que puedas revisarlas.

| Tema | Decisión | Motivo |
|---|---|---|
| TypeScript | 5.9.3 en lugar del 7.0 de la plantilla de Vite | `openapi-typescript` (P18) solo admite TypeScript 5 |
| Estilo de shadcn | Base Radix, estilo "nova" | Radix es lo previsto (fase 0, accesibilidad). Nova es la variante compacta de shadcn (botones de 32 px), que ayuda a que Explorar quepa sin scroll a 1366 × 768. Se cambia en `components.json` si prefieres el estilo clásico |
| Fuentes | Paquetes `@fontsource-variable/geist` y `geist-mono` en lugar del paquete `geist` | Mismas fuentes, auto-hospedadas. El paquete `geist` está pensado para Next.js; las de fontsource se integran directamente con Vite |
| `cn` | Paquete oficial `cn` de shadcn | Es el que instala hoy el CLI de shadcn, en lugar de `clsx` + `tailwind-merge` |
| Tooltips | Fondo `--popover` opaco con borde fuerte, sin flecha | El estilo nova los pinta claros; el diseño (2.1) los pide oscuros y opacos |
| Foco | `--ring` al 90 % | shadcn pinta el foco con `ring/50`, así que el anillo queda al 45 % del diseño (contraste 4.3:1). Con el 45 % de la tabla quedaría al 22 %, con 1.9:1 |
| Radios | sm 8, md 10, lg 12 y xl 16 px | Valores exactos de la tabla de la fase 1 |
| Paquetes | La escena 3D (three, R3F, drei), Recharts, Plotly, Zustand y zundo aún no se instalan | Llegarán en las fases 4 y 5, cuando se usen |

## Pruebas

| Dónde | Pruebas | Qué cubren |
|---|---|---|
| `interfaz/src/lib/geometria.test.ts` | 241 | Los 238 casos del contrato de geometría (tolerancia 1e-9), los dos lados del FOV y la conversión entre distancia y desplazamiento |
| `interfaz/src/lib/formato.test.ts` | 5 | Superíndices, menos tipográfico, BER con piso 10⁻¹², potencias y unidades |
| `interfaz/src/tema/tokens.test.ts` | 4 | `tokens.ts` coincide con `index.css` |
| `tests/test_openapi_al_dia.py` | 1 | El esquema que usa el front coincide con la API |

En total: 250 en Vitest y 82 en pytest (las 44 originales siguen sin cambios).

## Verificado en el navegador (1366 × 650)

- Desarrollo (`npm run dev`): todas las secciones, la ficha de un experimento, una clave inexistente, una ruta desconocida, el aviso de API caída y la recuperación al volver la API. No hay errores en la consola.
- Demo (`python -m servidor` con `dist/`): un enlace directo a `/experimentos/e3` funciona, y el código, el CSS, las fuentes y la API salen del mismo servidor local.
