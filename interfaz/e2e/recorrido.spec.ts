import { expect, test } from '@playwright/test'

/** Indicador, título y ruta de los diez estados, en orden. */
const ESTADOS = [
  ['1 / 7', 'Referencia E0', '/explorar'],
  ['2 / 7', 'Enlace limpio', '/explorar'],
  ['3 / 7', 'Polvo lognormal', '/explorar'],
  ['3 / 7', 'Polvo fijo', '/explorar'],
  ['4 / 7', 'Bloqueo', '/explorar'],
  ['5 / 7', 'Barrido E1', '/experimentos/E1'],
  ['5 / 7', 'Región operativa', '/region'],
  ['6 / 7', 'Wi-Fi 5 GHz', '/experimentos/wifi'],
  ['6 / 7', 'Validación', '/metodo'],
  ['7 / 7', 'Cierre', '/conclusiones'],
] as const

test('el recorrido guiado pasa por los 7 pasos sin errores ni esperas y Esc lo cierra', async ({ page }) => {
  const errores: string[] = []
  page.on('pageerror', (e) => errores.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errores.push(m.text())
  })

  await page.goto('/')
  await page.getByRole('button', { name: 'Presentar' }).click()
  const barra = page.getByRole('region', { name: 'Recorrido guiado' })
  await expect(barra.getByText('1 / 7')).toBeVisible({ timeout: 90_000 })

  // Tras la precarga, ningún paso pide nada a la API (salvo el latido de salud)
  const peticiones: string[] = []
  page.on('request', (r) => {
    const url = new URL(r.url())
    if (url.pathname.startsWith('/api/') && url.pathname !== '/api/salud') peticiones.push(`${r.method()} ${url.pathname}`)
  })

  for (const [i, [indicador, titulo, ruta]] of ESTADOS.entries()) {
    if (i > 0) await page.keyboard.press('ArrowRight')
    await expect(page).toHaveURL(new RegExp(`${ruta}$`, 'i'))
    await expect(barra.getByText(indicador)).toBeVisible()
    await expect(barra.getByText(titulo, { exact: true })).toBeVisible()
    await expect(barra.locator('p[aria-live]'), titulo).toHaveText(/\w/)
    await expect(page.locator('svg[data-foco]'), titulo).toBeAttached()
  }

  // En el último paso, la flecha no avanza más
  await page.keyboard.press('ArrowRight')
  await expect(barra.getByText('7 / 7')).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(barra).toHaveCount(0)
  await expect(page).toHaveURL(/\/$/)

  expect(peticiones).toEqual([])
  expect(errores).toEqual([])
})
