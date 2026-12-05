/**
 * Selección de Región operativa (qué mapa, 2D o 3D, modo de polvo y realizaciones). Vive en un
 * almacén para que siga igual al volver de Explorar con "Llevar a Explorar"; se pierde al recargar.
 */

import { create } from 'zustand'

import type { ModoBarrido } from '@/experimentos/resultados'

export type Fuente = 'e5' | 'mi'
export type Vista = '2d' | '3d'

interface EstadoRegion {
  fuente: Fuente
  vista: Vista
  /** Modo de polvo del mapa E5; null hasta que el usuario lo elige (lognormal, el del informe). */
  modo: ModoBarrido | null
  realizaciones: number | null
  poner: (parcial: Partial<Pick<EstadoRegion, 'fuente' | 'vista' | 'modo' | 'realizaciones'>>) => void
}

export const useRegion = create<EstadoRegion>()((set) => ({
  fuente: 'e5',
  vista: '2d',
  modo: null,
  realizaciones: null,
  poner: (parcial) => set(parcial),
}))
