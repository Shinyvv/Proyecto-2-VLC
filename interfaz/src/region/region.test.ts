import { describe, expect, it } from 'vitest'

import type { ResultadoTabla } from '@/experimentos/resultados'
import type { Parametros } from '@/explorar/parametros'
import * as formato from '@/lib/formato'
import { fila } from '@/prueba/filas'

import {
  celdaCercana, claveMiEscenario, claveRegion, dentroDeMalla, elegirMiEscenario, interpolarLogBer, malla, mallaDe,
  resumenEscenario, textoDiferencias, textoExtension,
} from './datos'

const BETAS = [0, 0.1, 0.2]
const DS = [4.5, 5, 5.5, 6]
// BER que crece con β y d; una celda bajo el piso y otra saturada
const ber = (b: number, d: number) => (b === 0 && d === 4.5 ? 0 : b === 0.2 && d === 6 ? 0.6 : 10 ** (-12 + 20 * b + 2 * (d - 4.5)))
const FILAS = BETAS.flatMap((b) => DS.map((d) => fila({ beta_por_m: b, distancia_m: d, ber_media: ber(b, d), outage: b / 2, outage_ic_inf: 0, outage_ic_sup: 0.2 })))

/** El formato separa número y unidad con un espacio fino: aquí se compara con espacios normales. */
const normal = (t: string) => t.replaceAll(formato.ESPACIO, ' ')

const P: Parametros = {
  escenario: 'E5', modelo_polvo: 'lognormal', beta_por_m: 0.2, sigma_ln: 0.35, beta_max_por_m: 0.5, p_b: 0, t_a_c: 25,
  fov_grados: 90, distancia_m: 7, p_t_w: 1, i_bg_ma: 1, realizaciones: 200, semilla: 42,
}

describe('malla β × d', () => {
  const m = malla([...FILAS].reverse())

  it('ordena los ejes y pone β en filas y d en columnas', () => {
    expect(m.betas).toEqual(BETAS)
    expect(m.ds).toEqual(DS)
    expect(m.logBer).toHaveLength(3)
    expect(m.logBer[0]).toHaveLength(4)
    expect(m.logBer[1][2]).toBeCloseTo(-12 + 2 + 2)
    expect(m.outage[2][0]).toBe(0.1)
  })

  it('acota log₁₀ BER entre el piso 10⁻¹² y 0.5', () => {
    expect(m.logBer[0][0]).toBe(-12)
    expect(m.logBer[2][3]).toBeCloseTo(Math.log10(0.5))
  })

  it('guarda la fila de cada celda y su texto', () => {
    expect(m.celdas[1][1]?.distancia_m).toBe(5)
    expect(m.textos[1][1]).toContain('β = 0.10')
  })

  it('reutiliza la malla de un mismo resultado', () => {
    const r = { filas: FILAS } as ResultadoTabla
    expect(mallaDe(r)).toBe(mallaDe(r))
  })
})

describe('el punto en la malla', () => {
  const m = malla(FILAS)

  it('encuentra la celda más cercana', () => {
    expect(celdaCercana(m, 0.12, 5.3)).toEqual({ i: 1, j: 2, beta: 0.1, d: 5.5 })
  })

  it('sabe si el punto cae en el mapa (con media celda de margen)', () => {
    expect(dentroDeMalla(m, 0.2, 6.2)).toBe(true)
    expect(dentroDeMalla(m, 0.26, 5)).toBe(false)
    expect(dentroDeMalla(m, 0.1, 4)).toBe(false)
  })

  it('interpola log₁₀ BER entre las celdas vecinas', () => {
    expect(interpolarLogBer(m, 0.1, 5)).toBeCloseTo(m.logBer[1][1]!)
    expect(interpolarLogBer(m, 0.15, 5.25)).toBeCloseTo((m.logBer[1][1]! + m.logBer[1][2]! + m.logBer[2][1]! + m.logBer[2][2]!) / 4)
  })

  it('describe su extensión', () => {
    expect(normal(textoExtension(m))).toBe('β de 0.00 a 0.20 m⁻¹ y d de 4.5 a 6.0 m')
  })
})

describe('Mi escenario', () => {
  it('su clave no depende de β, d ni realizaciones (son los ejes y la barra)', () => {
    expect(claveMiEscenario({ ...P, beta_por_m: 0, distancia_m: 4, realizaciones: 1000 })).toBe(claveMiEscenario(P))
    expect(claveMiEscenario({ ...P, fov_grados: 60 })).not.toBe(claveMiEscenario(P))
  })

  it('elige el de estas realizaciones o, con aviso, el del mismo escenario con otras', () => {
    const r200 = { filas: [], realizaciones: 200 } as unknown as ResultadoTabla
    const r500 = { filas: [], realizaciones: 500 } as unknown as ResultadoTabla
    expect(elegirMiEscenario({ [claveRegion(P, 200)]: r200 }, P, 200)).toMatchObject({ resultado: r200, coincide: true })
    expect(elegirMiEscenario({ [claveRegion(P, 500)]: r500 }, P, 200)).toMatchObject({ resultado: r500, coincide: false })
    expect(elegirMiEscenario({ [claveRegion({ ...P, p_b: 0.1 }, 200)]: r200 }, P, 200)).toBeNull()
  })

  it('resume sus parámetros (σ_ln solo con polvo lognormal)', () => {
    expect(normal(resumenEscenario(P))).toBe('polvo lognormal, σ_ln 0.35, FOV 90°, p_b 0.00, T_a 25 °C, P_t 1.0 W, I_bg 1.0 mA')
    expect(resumenEscenario({ ...P, modelo_polvo: 'fijo' })).not.toContain('σ_ln')
  })
})

describe('diferencias con el mapa', () => {
  it('las redacta con etiqueta y valores', () => {
    expect(
      textoDiferencias([
        { campo: 'fov_grados', valor: 60, referencia: 90 },
        { campo: 'modelo_polvo', valor: 'fijo', referencia: 'lognormal' },
      ]),
    ).toEqual(['FOV (60° frente a 90°)', 'Modelo de polvo (fijo frente a lognormal)'])
  })
})
