/**
 * Comparar A/B: dirección y valoración de la diferencia entre A (fijado) y B (actual).
 * Para outage y BER, bajar es mejorar; para SNR, margen y potencia, subir es mejorar.
 */

export type Sentido = 'menor_es_mejor' | 'mayor_es_mejor'
export type Valoracion = 'mejor' | 'peor' | 'igual'

export interface Diferencia {
  direccion: 'sube' | 'baja' | 'igual'
  valoracion: Valoracion
}

/**
 * Diferencia de B respecto de A. Las magnitudes logarítmicas (BER) se comparan en escala log,
 * de modo que el ruido de redondeo no marque cambios.
 */
export function diferencia(
  a: number | null | undefined,
  b: number | null | undefined,
  sentido: Sentido,
  { tolerancia = 1e-9, logaritmica = false }: { tolerancia?: number; logaritmica?: boolean } = {},
): Diferencia | null {
  if (a === null || a === undefined || b === null || b === undefined) return null
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null
  const va = logaritmica ? Math.log10(Math.max(a, 1e-12)) : a
  const vb = logaritmica ? Math.log10(Math.max(b, 1e-12)) : b
  if (Math.abs(vb - va) <= tolerancia) return { direccion: 'igual', valoracion: 'igual' }
  const sube = vb > va
  const mejora = sentido === 'mayor_es_mejor' ? sube : !sube
  return { direccion: sube ? 'sube' : 'baja', valoracion: mejora ? 'mejor' : 'peor' }
}
