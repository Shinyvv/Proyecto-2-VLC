/**
 * Cuentas del progreso de un recálculo (uno o varios trabajos de la API) y textos de tiempo.
 * Funciones puras: las prueba trabajos.test.ts.
 */

import type { Esquemas } from '@/api/cliente'

export type EstadoTrabajoApi = Esquemas['EstadoDeTrabajo']['estado']

export type FaseRecalculo = 'inactivo' | 'en_curso' | 'cancelando' | 'terminado' | 'cancelado' | 'error'

export interface ProgresoTrabajo {
  estado: EstadoTrabajoApi
  completados: number
  total: number
}

export interface EstadoRecalculo {
  fase: FaseRecalculo
  completados: number
  total: number
  /** Segundos que quedan, estimados con el ritmo observado; null hasta el primer punto. */
  restanteS: number | null
  error: string | null
}

export const INACTIVO: EstadoRecalculo = { fase: 'inactivo', completados: 0, total: 0, restanteS: null, error: null }

const FINALES: EstadoTrabajoApi[] = ['terminado', 'cancelado', 'error']

export function esFinal(estado: EstadoTrabajoApi): boolean {
  return FINALES.includes(estado)
}

/**
 * Suma el progreso de los trabajos. El tiempo restante sale del ritmo medio desde el inicio
 * (`transcurridoS`), así cubre también los trabajos que aún esperan en la cola.
 */
export function agregar(trabajos: ProgresoTrabajo[], transcurridoS: number, cancelando: boolean): EstadoRecalculo {
  const completados = trabajos.reduce((s, t) => s + t.completados, 0)
  const total = trabajos.reduce((s, t) => s + t.total, 0)
  const restanteS = completados > 0 && total > completados ? (transcurridoS / completados) * (total - completados) : null
  return { fase: cancelando ? 'cancelando' : 'en_curso', completados, total, restanteS, error: null }
}

/** Fase final de un recálculo a partir del estado final de cada trabajo. */
export function faseFinal(estados: EstadoTrabajoApi[]): FaseRecalculo {
  if (estados.includes('error')) return 'error'
  if (estados.includes('cancelado') || estados.length === 0) return 'cancelado'
  return 'terminado'
}

/** "menos de 1 s", "unos 4 s", "unos 45 s", "unos 2 min". */
export function textoSegundos(s: number): string {
  if (s < 1) return 'menos de 1 s'
  if (s < 90) return `unos ${Math.round(s)} s`
  return `unos ${Math.round(s / 60)} min`
}

/**
 * Tiempo previsto de un recálculo con otras realizaciones (o bits), a partir de lo que tardó el
 * precálculo en el portátil de desarrollo: escala lineal con el número de realizaciones.
 */
export function estimarSegundos(segundosPrecalculo: number, cantidadPrecalculo: number, cantidad: number): number {
  return cantidadPrecalculo > 0 ? (segundosPrecalculo * cantidad) / cantidadPrecalculo : segundosPrecalculo
}
