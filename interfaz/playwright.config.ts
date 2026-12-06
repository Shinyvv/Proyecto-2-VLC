import { defineConfig } from '@playwright/test'

/**
 * Prueba de humo del recorrido guiado (P1, fase 7). Usa el navegador ya instalado, sin descargar
 * ninguno: Chrome por defecto (la máquina de la demo) u otro canal de Chromium con
 * NAVEGADOR_PRUEBAS (por ejemplo, msedge donde no hay Chrome).
 * Levanta `npm run dev` (API en 8000 y front en 5173) o reutiliza el que ya esté en marcha.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 120_000,
  reporter: 'list',
  outputDir: './node_modules/.tmp/playwright',
  use: {
    baseURL: 'http://localhost:5173',
    channel: process.env.NAVEGADOR_PRUEBAS ?? 'chrome',
    viewport: { width: 1366, height: 768 },
    trace: 'off',
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 120_000,
  },
})
