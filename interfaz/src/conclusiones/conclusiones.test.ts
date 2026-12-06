import { describe, expect, it } from 'vitest'

import { RANGOS, type Parametros } from '@/explorar/parametros'
import * as formato from '@/lib/formato'

import { cifrasDe, dato, describirEstados, estadosDe, type CifrasPunto } from './cifras'
import { RECOMENDACIONES } from './contenido'

const E0: Parametros = {
  escenario: 'E0', modelo_polvo: 'fijo', beta_por_m: 0, sigma_ln: 0.35, beta_max_por_m: 1.5, p_b: 0,
  t_a_c: 25, fov_grados: 60, distancia_m: 4, p_t_w: 1, i_bg_ma: 1, realizaciones: 1000, semilla: 42,
}

/** El formato separa número y unidad con un espacio fino; aquí se compara con espacios normales. */
const normal = (texto: string) => texto.split(formato.ESPACIO).join(' ')
const rec = (n: number) => RECOMENDACIONES.find((r) => r.numero === n)!

function cifras(parcial: Partial<CifrasPunto>): CifrasPunto {
  return { snr: null, ber: null, outage: null, outageIc: [null, null], margen: null, fueraFov: false, estado: 'cumple', ...parcial }
}

function textoDato(n: number, a: Partial<CifrasPunto>, b: Partial<CifrasPunto>, extras = {}) {
  return normal(dato(rec(n), estadosDe(rec(n), E0), { a: cifras(a), b: cifras(b) }, extras))
}

describe('estados A y B de las conclusiones', () => {
  const descritos = (n: number) => {
    const { a, b } = estadosDe(rec(n), E0)
    const d = describirEstados(E0, a, b)
    return { comun: d.comun.map(normal), a: d.a.map(normal), b: d.b.map(normal) }
  }

  it('describen lo que comparten frente a E0 y lo que los distingue', () => {
    expect(descritos(1)).toEqual({ comun: ['β = 0.20 m⁻¹', 'polvo lognormal', 'FOV 90°'], a: ['d = 5.5 m'], b: ['d = 6.5 m'] })
    expect(descritos(2)).toEqual({ comun: ['p_b = 0.20'], a: ['P_t = 1 W'], b: ['P_t = 5 W'] })
    expect(descritos(3)).toEqual({ comun: ['d = 8.5 m'], a: ['FOV 60°'], b: ['FOV 90°'] })
    expect(descritos(4)).toEqual({
      comun: ['d = 6.0 m', 'β = 0.20 m⁻¹', 'polvo lognormal', 'FOV 90°'],
      a: ['T_a = 25 °C'],
      b: ['T_a = 70 °C'],
    })
    expect(descritos(5)).toEqual({ comun: ['d = 9.0 m', 'polvo lognormal', 'FOV 90°'], a: ['β = 0.00 m⁻¹'], b: ['β = 0.02 m⁻¹'] })
  })

  it('caben en los controles de Explorar', () => {
    for (const r of RECOMENDACIONES) {
      for (const p of [r.a, r.b, ...(r.extra?.puntos ?? [])]) {
        for (const [campo, valor] of Object.entries(p)) {
          const rango = RANGOS[campo as keyof typeof RANGOS]
          if (rango && typeof valor === 'number') {
            expect(valor, `${r.numero}: ${campo}`).toBeGreaterThanOrEqual(rango.min)
            expect(valor, `${r.numero}: ${campo}`).toBeLessThanOrEqual(rango.max)
          }
        }
      }
    }
  })
})

describe('cifras de un punto', () => {
  it('toma las métricas, el margen, el corte por FOV y el estado del enlace', () => {
    const respuesta = {
      metricas: { snr_db_media: 12.75, ber_media: 9.67e-3, outage: 0.288, outage_ic_inf: 0.261, outage_ic_sup: 0.317 },
      margen_nominal_db: 1.5,
      perdidas: { fuera_fov: false },
      estado: { ber: 'no_cumple', outage: 'no_cumple', enlace: 'no_cumple' },
    } as unknown as Parameters<typeof cifrasDe>[0]
    expect(cifrasDe(respuesta)).toEqual({
      snr: 12.75, ber: 9.67e-3, outage: 0.288, outageIc: [0.261, 0.317], margen: 1.5, fueraFov: false, estado: 'no_cumple',
    })
  })
})

describe('dato de cada conclusión', () => {
  it('1: la distancia a la que la BER cruza 10⁻³, o el salto de outage si no hay cruce', () => {
    expect(textoDato(1, { outage: 0.019 }, { outage: 0.288 }, { segura: { estado: 'cruce', distancia_m: 5.87 } })).toBe(
      'La BER cruza 10⁻³ a 5.9 m: con este polvo, ese es el alcance de la luminaria.',
    )
    expect(textoDato(1, { outage: 0.019 }, { outage: 0.288 })).toBe('De 5.5 m a 6.5 m, el outage pasa de 0.019 a 0.288.')
  })

  it('2: el margen sube pero el outage no se mueve', () => {
    expect(textoDato(2, { margen: 33.388, outage: 0.18 }, { margen: 47.323, outage: 0.18 })).toBe(
      'El margen sube 13.9 dB y el outage no se mueve: la potencia no arregla el bloqueo.',
    )
    expect(textoDato(2, { margen: 33.4, outage: 0.18 }, { margen: 47.3, outage: 0.1 })).toBe(
      'El margen sube 13.9 dB y el outage pasa de 0.180 a 0.100.',
    )
  })

  it('3: el coste del FOV amplio en el centro', () => {
    const puntos = [cifras({ snr: 43.19 }), cifras({ snr: 39.45 })]
    expect(textoDato(3, { outage: 1, fueraFov: true }, { outage: 0 }, { puntos })).toBe(
      'En el centro (d = 4 m), el FOV de 90° cuesta 3.7 dB de SNR (43.2 frente a 39.5 dB).',
    )
    expect(textoDato(3, { outage: 1 }, { outage: 0 })).toBe('A 8.5 m, el outage pasa de 1.000 a 0.000.')
  })

  it('4: la temperatura baja la SNR y, cerca de la transición, sube el outage', () => {
    expect(textoDato(4, { snr: 16.21, outage: 0.095 }, { snr: 14.65, outage: 0.146 })).toBe(
      'De 25 a 70 °C, la SNR media baja 1.6 dB: cerca de la transición, basta para subir el outage.',
    )
    expect(textoDato(4, { snr: 43.2, outage: 0 }, { snr: 41.5, outage: 0 })).toBe(
      'De 25 a 70 °C, la SNR media baja 1.7 dB y el outage apenas cambia.',
    )
  })

  it('5: con poco margen, un poco de polvo dispara el outage', () => {
    expect(textoDato(5, { margen: 1.48, outage: 0 }, { margen: -0.08, outage: 0.484 })).toBe(
      'Con solo 1.5 dB de margen nominal, un poco de polvo dispara el outage.',
    )
  })
})
