/**
 * Tokens del tema para lo que no lee variables CSS (escena 3D, Plotly).
 * Deben coincidir con src/index.css; tokens.test.ts lo comprueba.
 */

export const base = {
  background: '#060608',
  foreground: '#f4f4f5',
  popover: '#111115',
  mutedForeground: '#a1a1aa',
  textoTenue: '#8b8b94',
  lienzo: '#08080b',
} as const

export const series = {
  'chart-1': '#4b93f0',
  'chart-2': '#f07a45',
  'chart-3': '#2ec48d',
  'chart-4': '#f0b020',
  'chart-5': '#ec8ab0',
  'chart-6': '#3aa83a',
  'chart-7': '#8b7cf0',
  'chart-8': '#ef6464',
} as const

export type Estado = 'cumple' | 'atencion' | 'no_cumple'

export const estados: Record<Estado, string> = {
  cumple: '#3ccf7a',
  atencion: '#f5b93d',
  no_cumple: '#f87171',
}

export type Factor = 'geometria' | 'polvo' | 'bloqueo' | 'temperatura' | 'combinado'

export const factores: Record<Factor, string> = {
  geometria: '#4b93f0',
  polvo: '#c9a67a',
  bloqueo: '#ec8ab0',
  temperatura: '#ff8a65',
  combinado: '#b4b4bd',
}

/** Rampa secuencial de los mapas de calor: oscuro = BER baja, claro = BER alta (F4). */
export const rampaBer = ['#0d1b2a', '#14365c', '#1d558f', '#2f78c4', '#5b9ee6', '#9cc6f2', '#e3f0fd'] as const

/** Neutros de gráfico (rejilla, ejes, marcas, umbrales). */
export const neutrosGrafico = {
  rejilla: 'rgb(255 255 255 / 0.06)',
  ejes: 'rgb(255 255 255 / 0.14)',
  marcas: '#8b8b94',
  umbrales: '#a1a1aa',
} as const

/** Escena 3D: cono del LED en ámbar al 18 % para que se lea como luz y no como estado (F1). */
export const escena = {
  conoLed: series['chart-4'],
  opacidadCono: 0.18,
} as const
