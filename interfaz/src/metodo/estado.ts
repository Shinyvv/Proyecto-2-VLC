/** Selección de Método (pestaña, bits y semilla): se conserva al cambiar de sección. */

import { create } from 'zustand'

import { BITS_PRECALCULO, SEMILLA_PRECALCULO } from './validacion'

export type Pestana = 'validacion' | 'supuestos' | 'referencias'

interface EstadoMetodo {
  pestana: Pestana
  bits: number
  semilla: number
  poner: (parcial: Partial<Pick<EstadoMetodo, 'pestana' | 'bits' | 'semilla'>>) => void
}

export const useMetodo = create<EstadoMetodo>()((set) => ({
  pestana: 'validacion',
  bits: BITS_PRECALCULO,
  semilla: SEMILLA_PRECALCULO,
  poner: (parcial) => set(parcial),
}))
