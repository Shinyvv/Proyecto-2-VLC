import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import { expect, test, type Page } from '@playwright/test'

/**
 * Revisión en el equipo objetivo (fase 8). Mide lo que se puede medir de los criterios de
 * aceptación (prompt, sección 13) y escribe revision/informe.md con el equipo, las cifras y si
 * cumple cada uno. Falla al final si alguno no cumple, pero el informe se escribe siempre.
 */

interface Resultado {
  criterio: string
  medida: string
  cumple: boolean
}

const resultados: Resultado[] = []
const errores: string[] = []

function anotar(criterio: string, medida: string, cumple: boolean) {
  resultados.push({ criterio, medida, cumple })
}

const mediana = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)]
const ms = (v: number) => `${Math.round(v)} ms`

async function equipo(page: Page) {
  return page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl')
    const info = gl?.getExtension('WEBGL_debug_renderer_info')
    return {
      navegador: navigator.userAgent,
      nucleos: navigator.hardwareConcurrency,
      gpu: gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : 'desconocida',
      pantalla: `${screen.width} x ${screen.height}`,
      ventana: `${innerWidth} x ${innerHeight}`,
    }
  })
}

/**
 * Tiempo desde que la escena recibe una flecha hasta el primer fotograma pintado después de que llegue
 * la respuesta de /api/punto (el panel de KPI se pinta en ese fotograma).
 */
async function moverReceptor(page: Page) {
  return page.evaluate(
    () =>
      new Promise<number>((resolver) => {
        const escena = document.querySelector('[role="application"][aria-label^="Escena 3D"]')
        if (!escena) return resolver(-1)
        const t0 = performance.now()
        const observador = new PerformanceObserver((lista) => {
          if (lista.getEntries().some((e) => e.name.includes('/api/punto') && e.startTime >= t0)) {
            observador.disconnect()
            requestAnimationFrame(() => requestAnimationFrame(() => resolver(performance.now() - t0)))
          }
        })
        observador.observe({ type: 'resource' })
        escena.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
        setTimeout(() => {
          observador.disconnect()
          resolver(-1)
        }, 5000)
      }),
  )
}

/** Duración de cada fotograma mientras se gira la escena arrastrando el fondo. */
async function girarEscena(page: Page) {
  const caja = await page.getByRole('application', { name: /Escena 3D/ }).boundingBox()
  if (!caja) return []
  await page.evaluate(() => {
    const w = window as unknown as { __fotogramas: number[]; __midiendo: boolean }
    w.__fotogramas = []
    w.__midiendo = true
    let anterior = performance.now()
    const ciclo = (t: number) => {
      w.__fotogramas.push(t - anterior)
      anterior = t
      if (w.__midiendo) requestAnimationFrame(ciclo)
    }
    requestAnimationFrame(ciclo)
  })
  const x = caja.x + 80
  const y = caja.y + 80
  await page.mouse.move(x, y)
  await page.mouse.down()
  for (let i = 0; i < 120; i++) {
    await page.mouse.move(x + 300 * Math.sin(i / 20), y + 60 * Math.sin(i / 30))
    await page.waitForTimeout(16)
  }
  await page.mouse.up()
  return page.evaluate(() => {
    const w = window as unknown as { __fotogramas: number[]; __midiendo: boolean }
    w.__midiendo = false
    return w.__fotogramas.slice(5)
  })
}

test('revisión en el equipo objetivo', async ({ page }) => {
  page.on('pageerror', (e) => errores.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errores.push(m.text())
  })

  await page.goto('/')
  const datosEquipo = await equipo(page)

  // Explorar: carga, sin scroll y los tres paneles a la vez
  let t0 = Date.now()
  await page.getByRole('link', { name: 'Explorar' }).first().click()
  await expect(page.getByText('realizaciones en')).toBeVisible({ timeout: 60_000 })
  anotar('Explorar abre con escena y KPI', ms(Date.now() - t0), true)
  const medidas = await page.evaluate(() => {
    const main = document.querySelector('main')!
    const visible = (sel: string) => {
      const r = document.querySelector(sel)?.getBoundingClientRect()
      return !!r && r.width > 0 && r.bottom <= innerHeight && r.right <= innerWidth
    }
    return {
      sobra: main.scrollHeight - main.clientHeight,
      paneles: visible('[aria-label="Controles"]') && visible('[aria-label="Escena de la nave"]') && visible('[aria-label="Resultados"]'),
    }
  })
  anotar('Explorar sin scroll, con controles, escena y resultados visibles', `${medidas.sobra} px de scroll; paneles ${medidas.paneles ? 'visibles' : 'cortados'}`, medidas.sobra <= 0 && medidas.paneles)

  // KPI tras mover el receptor (criterio: menos de 0.3 s sin caché). Una semilla al azar hace que
  // ningún punto esté en la caché del servidor, aunque ya se hayan pedido en otra ejecución.
  const simulacion = page.getByRole('button', { name: 'Simulación' })
  if ((await simulacion.getAttribute('aria-expanded')) !== 'true') await simulacion.click()
  const pie = page.getByText('realizaciones en')
  const antesSemilla = await pie.textContent()
  await page.getByLabel('Semilla').fill(String(1000 + Math.floor(Math.random() * 1_000_000)))
  await page.getByLabel('Semilla').press('Enter')
  await expect(pie).not.toHaveText(antesSemilla ?? '')
  const muestras: number[] = []
  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(400)
    muestras.push(await moverReceptor(page))
  }
  const validas = muestras.filter((m) => m >= 0)
  anotar(
    'KPI tras mover el receptor, sin caché (< 300 ms)',
    validas.length ? `mediana ${ms(mediana(validas))}, máximo ${ms(Math.max(...validas))} (${validas.length} de ${muestras.length} medidas)` : 'sin medidas',
    validas.length === muestras.length && Math.max(...validas) < 300,
  )

  // Fluidez de la escena al girarla
  const fotogramas = await girarEscena(page)
  const medio = fotogramas.reduce((a, b) => a + b, 0) / Math.max(1, fotogramas.length)
  const p95 = [...fotogramas].sort((a, b) => a - b)[Math.floor(fotogramas.length * 0.95)] ?? 0
  anotar('Escena 3D fluida al girar (>= 30 fps de media, p95 < 50 ms)', `${(1000 / medio).toFixed(0)} fps de media, p95 ${ms(p95)}`, 1000 / medio >= 30 && p95 < 50)

  // Región operativa desde Explorar (criterio: menos de 10 s)
  t0 = Date.now()
  await page.getByRole('link', { name: 'Región operativa' }).click()
  await expect(page.locator('[data-presentacion="tu-punto"]')).toContainText('región segura', { timeout: 30_000 })
  await expect(page.locator('[data-presentacion="mapa"] .main-svg').first()).toBeVisible({ timeout: 30_000 })
  const region = Date.now() - t0
  anotar('Punto actual en la región segura desde Explorar (< 10 s)', ms(region), region < 10_000)

  // Recorrido guiado: preparación y cada paso
  t0 = Date.now()
  await page.getByRole('button', { name: 'Presentar' }).click()
  const barra = page.getByRole('region', { name: 'Recorrido guiado' })
  await expect(barra.getByText('1 / 7')).toBeVisible({ timeout: 120_000 })
  anotar('Preparación del recorrido guiado', ms(Date.now() - t0), true)
  const pasos: number[] = []
  for (let i = 1; i < 10; i++) {
    const t = Date.now()
    await page.keyboard.press('ArrowRight')
    await expect(barra.locator('p[aria-live]')).toHaveText(/\w/)
    await expect(page.locator('svg[data-foco]')).toBeAttached()
    pasos.push(Date.now() - t)
  }
  anotar('Cada paso del recorrido, ya preparado (< 1 s)', `mediana ${ms(mediana(pasos))}, máximo ${ms(Math.max(...pasos))}`, Math.max(...pasos) < 1000)
  await page.keyboard.press('Escape')
  await expect(barra).toHaveCount(0)

  anotar('Sin errores en la consola', errores.length ? errores.slice(0, 5).join(' | ') : 'ninguno', errores.length === 0)

  // Informe
  const filas = resultados.map((r) => `| ${r.criterio} | ${r.medida} | ${r.cumple ? 'Sí' : 'No'} |`).join('\n')
  const informe = `# Revisión en el equipo objetivo

Fecha: ${new Date().toISOString().slice(0, 16).replace('T', ' ')}

| Equipo | |
|---|---|
| Navegador | ${datosEquipo.navegador} |
| Gráfica (WebGL) | ${datosEquipo.gpu} |
| Núcleos | ${datosEquipo.nucleos} |
| Pantalla | ${datosEquipo.pantalla} |
| Área de la página | ${datosEquipo.ventana} |

| Criterio | Medida | Cumple |
|---|---|---|
${filas}

Lo que no se mide aquí (aspecto, textos, contraste) está en la lista de comprobación de docs/rediseno/fase8_cierre.md.
`
  const carpeta = path.resolve(import.meta.dirname, '..', 'revision')
  mkdirSync(carpeta, { recursive: true })
  writeFileSync(path.join(carpeta, 'informe.md'), informe, 'utf-8')
  console.log(`\n${informe}`)

  expect(resultados.filter((r) => !r.cumple).map((r) => r.criterio)).toEqual([])
})
