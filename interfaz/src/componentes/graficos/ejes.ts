/**
 * Ejes y referencias comunes de los gráficos (fase 1, 8.4): BER en escala log con marcas
 * 10⁻¹² … 1 y piso 10⁻¹², ejes y rejilla tenues, rótulos de umbral en mono 10 px.
 */

import * as formato from '@/lib/formato'
import { neutrosGrafico } from '@/tema/tokens'

export const MARCAS_BER = [1e-12, 1e-9, 1e-6, 1e-3, 1]
export const DOMINIO_BER: [number, number] = [formato.PISO_BER, 1]

/** "10⁻⁹" para las marcas del eje de BER. */
export function marcaPotencia(v: number): string {
  const e = Math.round(Math.log10(v))
  return e === 0 ? '1' : `10${formato.superindice(e)}`
}

/** La escala log no admite 0: la BER se lleva al piso 10⁻¹². */
export function conPiso(ber: number | null | undefined): number | null {
  return ber === null || ber === undefined ? null : Math.max(ber, formato.PISO_BER)
}

export const EJE = {
  stroke: neutrosGrafico.ejes,
  tick: { fill: neutrosGrafico.marcas, fontSize: 10, fontFamily: 'var(--font-mono)' },
  tickLine: false,
} as const

export const REJILLA = { stroke: neutrosGrafico.rejilla, vertical: false } as const

export function rotuloReferencia(texto: string, posicion: 'insideTopLeft' | 'insideTopRight' | 'insideBottomLeft' | 'insideBottomRight' | 'top' | 'right' = 'insideTopRight') {
  return { value: texto, position: posicion, fill: neutrosGrafico.umbrales, fontSize: 10, fontFamily: 'var(--font-mono)' }
}
