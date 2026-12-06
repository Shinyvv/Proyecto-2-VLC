import { defineConfig } from '@playwright/test'

/**
 * Revisión en el equipo objetivo (fase 8): mide en la build de producción los criterios de
 * aceptación que se pueden medir y escribe revision/informe.md. Usa el Chrome instalado (o el canal
 * de NAVEGADOR_PRUEBAS, o el ejecutable de RUTA_NAVEGADOR). Levanta `npm run demo` (build y servidor en 8000) o reutiliza el que esté
 * en marcha; para medir sin caché del servidor, conviene arrancarlo de nuevo antes.
 */
export default defineConfig({
  testDir: './e2e',
  testMatch: 'revision.spec.ts',
  timeout: 300_000,
  reporter: 'list',
  outputDir: './node_modules/.tmp/playwright-revision',
  use: {
    baseURL: 'http://127.0.0.1:8000',
    // RUTA_NAVEGADOR (por ejemplo /usr/bin/chromium) manda sobre el canal
    ...(process.env.RUTA_NAVEGADOR
      ? { launchOptions: { executablePath: process.env.RUTA_NAVEGADOR } }
      : { channel: process.env.NAVEGADOR_PRUEBAS ?? 'chrome' }),
    // Lo que deja Chrome a la página en 1366 x 768 con pestañas y barra de direcciones
    viewport: { width: 1366, height: 650 },
    trace: 'off',
    // Con ventana: sin ella, Chrome puede pintar WebGL por software y la fluidez medida no sería la real
    headless: false,
  },
  webServer: {
    command: 'npm run demo',
    url: 'http://127.0.0.1:8000/api/salud',
    reuseExistingServer: true,
    timeout: 300_000,
  },
})
