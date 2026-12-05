import { describe, expect, it } from 'vitest'

import { agregar, esFinal, estimarSegundos, faseFinal, textoSegundos } from './progreso'

describe('progreso de un recálculo', () => {
  it('suma los trabajos y estima lo que queda con el ritmo observado', () => {
    const e = agregar(
      [
        { estado: 'en_curso', completados: 10, total: 20 },
        { estado: 'en_cola', completados: 0, total: 20 },
      ],
      5,
      false,
    )
    expect(e).toMatchObject({ fase: 'en_curso', completados: 10, total: 40 })
    expect(e.restanteS).toBeCloseTo(15) // 0.5 s por punto, 30 puntos por hacer
  })

  it('no estima antes del primer punto ni cuando ya terminó', () => {
    expect(agregar([{ estado: 'en_curso', completados: 0, total: 10 }], 2, false).restanteS).toBeNull()
    expect(agregar([{ estado: 'terminado', completados: 10, total: 10 }], 2, false).restanteS).toBeNull()
  })

  it('marca la cancelación en curso', () => {
    expect(agregar([{ estado: 'en_curso', completados: 1, total: 4 }], 1, true).fase).toBe('cancelando')
  })

  it('decide la fase final: el error manda, luego la cancelación', () => {
    expect(faseFinal(['terminado', 'terminado'])).toBe('terminado')
    expect(faseFinal(['terminado', 'cancelado'])).toBe('cancelado')
    expect(faseFinal(['cancelado', 'error'])).toBe('error')
    expect(faseFinal([])).toBe('cancelado')
  })

  it('reconoce los estados finales de la API', () => {
    expect(['terminado', 'cancelado', 'error'].every((e) => esFinal(e as never))).toBe(true)
    expect(esFinal('en_curso')).toBe(false)
    expect(esFinal('en_cola')).toBe(false)
  })
})

describe('tiempos', () => {
  it('redacta los segundos', () => {
    expect(textoSegundos(0.4)).toBe('menos de 1 s')
    expect(textoSegundos(4.4)).toBe('unos 4 s')
    expect(textoSegundos(89)).toBe('unos 89 s')
    expect(textoSegundos(150)).toBe('unos 3 min')
  })

  it('escala el precálculo con las realizaciones', () => {
    expect(estimarSegundos(4.74, 200, 1000)).toBeCloseTo(23.7)
    expect(estimarSegundos(3, 0, 100)).toBe(3)
  })
})
