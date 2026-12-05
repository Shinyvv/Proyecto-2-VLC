import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import {
  desplazamientoParaDistancia, distanciaParaDesplazamiento, geometria,
  type EntradaGeometria, type SalidaGeometria,
} from './geometria'

interface Contrato {
  version: number
  casos: { entrada: EntradaGeometria; salida: SalidaGeometria }[]
}

// Generado por tests/contratos/generar_contrato_geometria.py desde app/core/geometry.py
const contrato: Contrato = JSON.parse(
  readFileSync(new URL('../../../tests/contratos/geometria.json', import.meta.url), 'utf8'),
)
const TOLERANCIA = 1e-9

describe('geometría frente al contrato de Python', () => {
  it('tiene casos a ambos lados del FOV', () => {
    expect(contrato.casos.length).toBeGreaterThan(200)
    expect(new Set(contrato.casos.map((c) => c.salida.dentro_fov))).toEqual(new Set([true, false]))
  })

  it.each(contrato.casos.map((c, i) => [i, c] as const))('caso %i', (_, { entrada, salida }) => {
    const r = geometria(entrada)
    for (const campo of ['dz_m', 'distancia_m', 'phi_grados', 'psi_grados', 'radio_huella_m'] as const) {
      expect(r[campo]).toBeCloseTo(salida[campo], 9)
      expect(Math.abs(r[campo] - salida[campo])).toBeLessThan(TOLERANCIA)
    }
    for (const campo of ['radio_fov_m', 'corte_fov_m'] as const) {
      if (salida[campo] === null) expect(r[campo]).toBeNull()
      else expect(Math.abs((r[campo] ?? Number.NaN) - salida[campo])).toBeLessThan(TOLERANCIA)
    }
    expect(r.dentro_fov).toBe(salida.dentro_fov)
    expect(r.dentro_cono).toBe(salida.dentro_cono)
  })
})

describe('distancia y desplazamiento', () => {
  it('son inversas', () => {
    expect(desplazamientoParaDistancia(4, 5)).toBeCloseTo(3, 12)
    expect(distanciaParaDesplazamiento(4, 3)).toBeCloseTo(5, 12)
  })

  it('rechaza d < dz', () => {
    expect(() => desplazamientoParaDistancia(4, 3.9)).toThrow(RangeError)
  })
})
