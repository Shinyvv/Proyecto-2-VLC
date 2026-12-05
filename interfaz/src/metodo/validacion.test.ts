import { describe, expect, it } from 'vitest'

import { fila } from '@/prueba/filas'

import { decadas, probabilidadFuera, puntosValidacion, rangoSnr, veredicto } from './validacion'

const mc = (beta: number, snr: number, analitica: number, berMc: number, inf: number, sup: number, errores: number) =>
  fila({ beta_por_m: beta, snr_db_media: snr, ber_media: analitica, ber_mc: berMc, ber_mc_ic_inf: inf, ber_mc_ic_sup: sup, errores_mc: errores })

describe('puntos de la validación Monte Carlo', () => {
  const puntos = puntosValidacion([
    mc(0.005, 10.9, 2.3e-4, 2.1e-4, 1.8e-4, 2.4e-4, 207),
    mc(0.05, 8, 6e-3, 5e-3, 4.5e-3, 5.5e-3, 5000),
    mc(0.1, 5, 0.04, 0.04, 0.039, 0.041, 50),
    fila({ beta_por_m: 0.2 }),
  ])

  it('descarta filas sin Monte Carlo y marca dentro del IC y errores suficientes', () => {
    expect(puntos).toHaveLength(3)
    expect(puntos.map((p) => p.dentro)).toEqual([true, false, true])
    expect(puntos.map((p) => p.suficientes)).toEqual([true, true, false])
  })

  it('da el veredicto: como mucho un punto fuera', () => {
    expect(veredicto(puntos)).toMatchObject({ dentro: 2, total: 3, correcto: true, minErrores: 50, conPocosErrores: 1 })
    const dosFuera = puntosValidacion([mc(0.1, 5, 0.5, 0.04, 0.039, 0.041, 500), mc(0.2, 4, 0.5, 0.04, 0.039, 0.041, 500)])
    expect(veredicto(dosFuera).correcto).toBe(false)
  })

  it('el rango de SNR de la curva deja medio dB a cada lado', () => {
    expect(rangoSnr(puntos)).toEqual([4.5, 11.4])
    expect(rangoSnr([])).toBeNull()
  })
})

describe('probabilidad de puntos fuera por azar', () => {
  it('con 7 puntos e IC del 95 %, dos o más fuera es un 4.4 %', () => {
    expect(probabilidadFuera(7, 2)).toBeCloseTo(0.0444, 3)
    expect(probabilidadFuera(7, 1)).toBeCloseTo(1 - 0.95 ** 7, 6)
  })
})

describe('eje logarítmico', () => {
  it('cubre las décadas de los datos', () => {
    expect(decadas([2.3e-4, 0.04])).toEqual({ dominio: [1e-4, 0.1], marcas: [1e-4, 1e-3, 1e-2, 1e-1] })
  })

  it('abre al menos dos décadas e ignora ceros', () => {
    const { dominio } = decadas([0, 2e-3, 5e-3])
    expect(dominio[0]).toBeCloseTo(1e-4)
    expect(dominio[1]).toBeCloseTo(1e-2)
  })
})
