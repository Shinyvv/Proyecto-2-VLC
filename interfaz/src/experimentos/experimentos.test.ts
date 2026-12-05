import { describe, expect, it } from 'vitest'

import { fila } from '@/prueba/filas'

import { barridoDe, insigniasExperimento, modosDe } from './catalogo'
import { LECTOR_WIFI, tablaMetrica, type EjeX, type Serie } from './graficos/series'
import { claveResultado, elegirResultado, type ResultadoTabla } from './resultados'

const EJE_D: EjeX = { valor: (f) => f.distancia_m, titulo: 'd', marca: String, tooltip: String }

describe('tablaMetrica', () => {
  const filas = [
    fila({ distancia_m: 5, ber_media: 1e-15, outage: 0.2, outage_ic_inf: 0.1, outage_ic_sup: 0.35, snr_db_media: 20 }),
    fila({ distancia_m: 4, ber_media: 0.495, outage: 1, outage_ic_inf: 0.9, outage_ic_sup: 1, snr_db_media: -3 }),
  ]
  const serie: Serie = { id: 'a', nombre: 'A', color: '#fff', filas }

  it('ordena por x y lleva la BER al piso de 10⁻¹²', () => {
    const t = tablaMetrica([serie], EJE_D, 'ber')
    expect(t.map((r) => r.x)).toEqual([4, 5])
    expect(t[1].a).toBe(1e-12)
  })

  it('oculta la SNR donde la BER satura', () => {
    const t = tablaMetrica([serie], EJE_D, 'snr')
    expect(t[0].a).toBeNull()
    expect(t[1].a).toBe(20)
  })

  it('da el IC del outage como desviaciones para ErrorBar', () => {
    const t = tablaMetrica([serie], EJE_D, 'outage')
    expect(t[1].a_ic[0]).toBeCloseTo(0.1)
    expect(t[1].a_ic[1]).toBeCloseTo(0.15)
  })

  it('las referencias solo salen en sus métricas, sin IC, con su propio valor', () => {
    const ref: Serie = { id: 'r', nombre: 'Ref', color: '#888', filas, referencia: true, metricas: ['outage'], valor: { outage: () => 0.5 } }
    expect(tablaMetrica([serie, ref], EJE_D, 'outage')[0]).toMatchObject({ r: 0.5 })
    expect(tablaMetrica([serie, ref], EJE_D, 'outage')[0].r_ic).toBeUndefined()
    expect(tablaMetrica([serie, ref], EJE_D, 'ber')[0].r).toBeUndefined()
  })

  it('el lector de Wi-Fi lee sus columnas', () => {
    const w = [fila({ distancia_m: 4, ber_media: 0.1, wifi_ber_media: 2e-3 })]
    expect(tablaMetrica([{ id: 'w', nombre: 'W', color: '#fff', filas: w, lector: LECTOR_WIFI }], EJE_D, 'ber')[0].w).toBe(2e-3)
  })
})

describe('insignias de configuración', () => {
  const base = ['d 9.00 m', 'β 0 m⁻¹ lognormal', 'FOV 90°', '25 °C', 'p_b 0']

  it('E1 cambia la insignia de β por su barrido y añade el modo', () => {
    const filas = [0, 0.1, 0.2].map((b) => fila({ beta_por_m: b }))
    expect(insigniasExperimento('E1', base, filas, 'fijo')).toEqual(['d 9.00 m', 'FOV 90°', '25 °C', 'p_b 0', 'β 0 a 0.20 m⁻¹ · 3 puntos', 'polvo fijo'])
  })

  it('E2 lista sus β y el rango de distancias', () => {
    const filas = [4, 6, 9].flatMap((d) => [0, 0.1].map((b) => fila({ distancia_m: d, beta_por_m: b })))
    expect(barridoDe('E2', filas).insignias).toEqual(['d 4 a 9 m · 3 puntos', 'β 0.0 y 0.1 m⁻¹'])
  })

  it('al comparar modos lo dice; sin modo no añade nada', () => {
    expect(insigniasExperimento('E3', base, [], 'ambos').at(-1)).toBe('polvo lognormal y fijo')
    expect(insigniasExperimento('E3', base, [fila({ p_b: 0 }), fila({ p_b: 0.3 })], null)).toEqual([
      'd 9.00 m', 'β 0 m⁻¹ lognormal', 'FOV 90°', '25 °C', 'p_b 0 a 0.30 · 2 puntos',
    ])
  })

  it('"Comparar ambos" pide los dos modos', () => {
    expect(modosDe('ambos')).toEqual(['lognormal', 'fijo'])
    expect(modosDe('fijo')).toEqual(['fijo'])
  })
})

describe('qué resultado se muestra', () => {
  const pre = { filas: [], precalculado: true, realizaciones: 200, semilla: 42, segundos: 1, archivo_csv: null } as ResultadoTabla
  const rec = { ...pre, precalculado: false, realizaciones: 500 }

  it('lo recalculado manda; si no, el precalculado, con aviso si no coincide', () => {
    expect(elegirResultado(pre, rec, false)).toMatchObject({ origen: 'recalculado', coincide: true })
    expect(elegirResultado(pre, undefined, true)).toMatchObject({ origen: 'precalculado', coincide: true })
    expect(elegirResultado(pre, undefined, false)).toMatchObject({ origen: 'precalculado', coincide: false })
    expect(elegirResultado(undefined, undefined, true)).toBeNull()
  })

  it('la clave del recálculo distingue cada configuración', () => {
    expect(claveResultado('experimento', 'E1', 'fijo', 500, 42)).toBe('experimento|E1|fijo|500|42')
    expect(claveResultado('experimento', 'E3', null, 500, 42)).toBe('experimento|E3|-|500|42')
  })
})
