import { describe, expect, it } from 'vitest'

import { SECCIONES } from '@/componentes/marco/secciones'

import { ENTRADAS, FACTORES } from './contenido'

describe('Inicio', () => {
  it('las cuatro tarjetas de entrada llevan a secciones de la navegación', () => {
    const rutas = SECCIONES.map((s) => s.ruta)
    expect(ENTRADAS.map((e) => e.ruta)).toEqual(['/explorar', '/region', '/experimentos', '/metodo'])
    ENTRADAS.forEach((e) => expect(rutas).toContain(e.ruta))
  })

  it('cada factor enlaza con su experimento, sin repetir', () => {
    expect(FACTORES.map((f) => [f.factor, f.experimento])).toEqual([
      ['geometria', 'E2'],
      ['polvo', 'E1'],
      ['bloqueo', 'E3'],
      ['temperatura', 'E4'],
    ])
  })
})
