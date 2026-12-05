import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// El front de desarrollo (5173) reenvía /api al servidor FastAPI (8000).
// En la demo no hace falta: `python -m servidor` sirve el front ya compilado (dist/).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, 'src') },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
  build: {
    // Uso local y con carga diferida: la escena 3D (three, R3F, drei) va en su propio fragmento de
    // unos 960 kB y solo se pide al entrar en Explorar; Plotly parcial (mapas de calor, contornos,
    // superficie y dispersión 3D, P17) ocupa unos 1.7 MB y solo se pide al entrar en Región operativa.
    // El aviso por defecto (500 kB) no aporta aquí.
    chunkSizeWarningLimit: 1800,
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
})
