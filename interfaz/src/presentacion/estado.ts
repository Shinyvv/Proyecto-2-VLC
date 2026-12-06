/**
 * Estado del modo presentación. Va aparte y sin dependencias para que el marco y la navegación lo
 * lean sin cargar el recorrido, que se descarga al pulsar Presentar.
 */

import { create } from 'zustand'

import type { Parametros } from '@/explorar/parametros'

export type Fase = 'inactivo' | 'preparando' | 'activo'

export interface EstadoPresentacion<G = unknown> {
  fase: Fase
  indice: number
  progreso: { hechas: number; total: number }
  error: string | null
  /** E0, base de los parámetros de cada paso. */
  base: Parametros | null
  /** Lo que el usuario tenía al entrar (lo rellena y lo repone almacen.ts). */
  guardado: G | null
}

export const usePresentacion = create<EstadoPresentacion>()(() => ({
  fase: 'inactivo',
  indice: 0,
  progreso: { hechas: 0, total: 0 },
  error: null,
  base: null,
  guardado: null,
}))
