/**
 * Series de los paneles de métricas: qué columna lee cada serie (VLC o Wi-Fi), trazos y la tabla
 * por valor de x que dibuja Recharts. Funciones puras (las prueba experimentos.test.ts).
 */

import { conPiso } from '@/componentes/graficos/ejes'

import type { Fila } from '../resultados'

export type Metrica = 'ber' | 'outage' | 'snr'
export type Trazo = 'continuo' | 'discontinuo' | 'punteado'

/** Por encima de esta BER la SNR media no se dibuja: el enlace ya está saturado (app/core/data.py). */
const BER_SATURADA = 0.49

export interface Lector {
  ber: (f: Fila) => number | null | undefined
  outage: (f: Fila) => number | null | undefined
  ic: (f: Fila) => [number, number] | null
  snr: (f: Fila) => number | null | undefined
}

function ic(inf: number | null | undefined, sup: number | null | undefined): [number, number] | null {
  return inf === null || inf === undefined || sup === null || sup === undefined ? null : [inf, sup]
}

export const LECTOR_VLC: Lector = {
  ber: (f) => f.ber_media,
  outage: (f) => f.outage,
  ic: (f) => ic(f.outage_ic_inf, f.outage_ic_sup),
  snr: (f) => f.snr_db_media,
}

export const LECTOR_WIFI: Lector = {
  ber: (f) => f.wifi_ber_media,
  outage: (f) => f.wifi_outage,
  ic: (f) => ic(f.wifi_outage_ic_inf, f.wifi_outage_ic_sup),
  snr: (f) => f.wifi_snr_db_media,
}

export interface Serie {
  id: string
  nombre: string
  color: string
  filas: Fila[]
  lector?: Lector
  trazo?: Trazo
  /** Línea de referencia teórica: fina, sin marcadores ni IC y sin fila en el tooltip. */
  referencia?: boolean
  /** Métricas en las que aparece (por defecto, todas). */
  metricas?: Metrica[]
  /** Valores propios de una referencia (por ejemplo P_out = p_b). */
  valor?: Partial<Record<Metrica, (f: Fila) => number | null>>
}

export interface EjeX {
  valor: (f: Fila) => number | null | undefined
  titulo: string
  marca: (v: number) => string
  tooltip: (v: number) => string
  marcas?: number[]
  dominio?: [number, number]
}

export const GUIONES: Record<Trazo, string | undefined> = { continuo: undefined, discontinuo: '5 3', punteado: '1.5 3' }

export const TITULOS: Record<Metrica, string> = {
  ber: 'BER media',
  outage: 'Probabilidad de interrupción (IC 95 %)',
  snr: 'SNR media (dB)',
}

export type FilaGrafico = Record<string, number | null | [number, number]> & { x: number }

function valorDe(s: Serie, m: Metrica, f: Fila): number | null {
  const lector = s.lector ?? LECTOR_VLC
  const propio = s.valor?.[m]
  const v = propio ? propio(f) : lector[m](f)
  if (v === null || v === undefined || !Number.isFinite(v)) return null
  if (m === 'ber') return conPiso(v)
  if (m === 'snr' && !propio) {
    const ber = lector.ber(f)
    return ber !== null && ber !== undefined && ber >= BER_SATURADA ? null : v
  }
  return v
}

/** Una tabla por x con una columna por serie (y su IC como desviaciones para ErrorBar). */
export function tablaMetrica(series: Serie[], eje: EjeX, m: Metrica): FilaGrafico[] {
  const porX = new Map<number, FilaGrafico>()
  for (const s of series) {
    if (s.metricas && !s.metricas.includes(m)) continue
    for (const f of s.filas) {
      const x = eje.valor(f)
      if (x === null || x === undefined) continue
      const fila = porX.get(x) ?? { x }
      const v = valorDe(s, m, f)
      fila[s.id] = v
      if (m === 'outage' && !s.referencia && v !== null) {
        const intervalo = (s.lector ?? LECTOR_VLC).ic(f)
        if (intervalo) fila[`${s.id}_ic`] = [Math.max(0, v - intervalo[0]), Math.max(0, intervalo[1] - v)]
      }
      porX.set(x, fila)
    }
  }
  return [...porX.values()].sort((a, b) => a.x - b.x)
}
