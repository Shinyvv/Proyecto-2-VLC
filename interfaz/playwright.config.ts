import { defineConfig } from '@playwright/test'

/**
 * Prueba de humo del recorrido guiado (P1, fase 7). Usa el navegador ya instalado, sin descargar
 * ninguno: Chrome por defecto (la máquina de la demo), otro canal con NAVEGADOR_PRUEBAS
 * (por ejemplo, msedge donde no hay Chrome) o un ejecutable con RUTA_NAVEGADOR (por ejemplo, Chromium).
 * Levanta `npm run dev` (API en 8000 y front en 5173) o reutiliza el que ya esté en marcha.
 */
export default defineConfig({
  testDir: './e2e',
  testMatch: 'recorrido.spec.ts',
  timeout: 120_000,
  reporter: 'list',
  outputDir: './node_modules/.tmp/playwright',
  use: {
    baseURL: 'http://localhost:5173',
    // RUTA_NAVEGADOR (por ejemplo /usr/bin/chromium) manda sobre el canal
    ...(process.env.RUTA_NAVEGADOR
      ? { launchOptions: { executablePath: process.env.RUTA_NAVEGADOR } }
      : { channel: process.env.NAVEGADOR_PRUEBAS ?? 'chrome' }),
    viewport: { width: 1366, height: 768 },
    trace: 'off',
  },
  webServer: {
    command: 'npm run dev',
    // A través del proxy de Vite: responde cuando están listos el front y la API
    url: 'http://localhost:5173/api/salud',
    reuseExistingServer: true,
    timeout: 120_000,
  },
})
