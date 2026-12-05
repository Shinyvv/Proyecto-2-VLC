/** Selección de Método (pestaña, bits y semilla): se conserva al cambiar de sección. */

import { create } from 'zustand'

import { SEMILLA_PRECALCULO } from './validacion'

export type Pestana = 'validacion' | 'supuestos' | 'referencias'

interface EstadoMetodo {
  pestana: Pestana
  bits: number
  semilla: number
  poner: (parcial: Partial<Pick<EstadoMetodo, 'pestana' | 'bits' | 'semilla'>>) => void
}

export const useMetodo = create<EstadoMetodo>()((set) => ({
  pestana: 'validacion',
  bits: 1_000_000,
  semilla: SEMILLA_PRECALCULO,
  poner: (parcial) => set(parcial),
}))
