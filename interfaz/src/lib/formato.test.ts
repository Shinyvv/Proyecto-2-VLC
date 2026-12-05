import { describe, expect, it } from 'vitest'

import * as f from './formato'

// Para leer las expectativas: "_" es el espacio no separable y "-" el menos tipográfico.
const legible = (s: string) => s.replaceAll(f.ESPACIO, '_').replaceAll(f.MENOS, '-')

describe('formato', () => {
  it('superíndices', () => {
    expect(f.superindice(-3)).toBe('⁻³')
    expect(f.superindice(-12)).toBe('⁻¹²')
    expect(f.superindice(10)).toBe('¹⁰')
  })

  it('números con menos tipográfico y sin "-0"', () => {
    expect(f.numero(-23.14, 1)).toBe('−23.1')
    expect(f.numero(-0.04, 1)).toBe('0.0')
    expect(f.numero(43.188, 1)).toBe('43.2')
  })

  it('BER', () => {
    expect(f.ber(0)).toBe('< 10⁻¹²')
    expect(f.ber(5e-13)).toBe(f.ber(0))
    expect(f.ber(0.0104)).toBe('1.0·10⁻²')
    expect(f.ber(7.24e-5)).toBe('7.2·10⁻⁵')
    expect(f.ber(9.96e-4)).toBe('1.0·10⁻³') // la mantisa redondeada a 10 sube el exponente
    expect(f.ber(0.5)).toBe('0.50')
    expect(f.ber(null)).toBe(f.SIN_DATO)
    expect(f.ber(Number.NaN)).toBe(f.SIN_DATO)
  })

  it('potencia y dBm', () => {
    expect(legible(f.potencia(4.89e-6))).toBe('4.89_µW')
    expect(legible(f.potencia(0.82))).toBe('0.82_W')
    expect(legible(f.potencia(2.5e-4))).toBe('250_µW')
    expect(legible(f.potencia(0))).toBe('0_W')
    expect(legible(f.dbm(4.89e-6))).toBe('-23.1_dBm')
    expect(f.dbm(0)).toBe(f.SIN_DATO)
  })

  it('unidades', () => {
    expect(legible(f.db(43.188))).toBe('43.2_dB')
    expect(legible(f.distancia(4))).toBe('4.00_m')
    expect(f.angulo(60, 0)).toBe('60°')
    expect(legible(f.temperatura(85))).toBe('85_°C')
    expect(legible(f.beta(0.2))).toBe('0.20_m⁻¹')
    expect(f.outage(0.2731)).toBe('0.273')
    expect(f.intervalo(0, 0.00383)).toBe('[0.000, 0.004]')
  })
})
