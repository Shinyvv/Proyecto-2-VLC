/**
 * Resultados de Experimentos, Región y Método: los precalculados vienen de la API y los
 * recalculados se guardan aquí durante la sesión, uno por configuración. Al volver a elegir esa
 * configuración se ven sin recalcular; al recargar la página se vuelve al precalculado.
 */

import { queryOptions, useQuery } from '@tanstack/react-query'
import { create } from 'zustand'

import { cliente, datos, type Esquemas } from '@/api/cliente'

export type ResultadoTabla = Esquemas['ResultadoTabla']
export type Fila = Esquemas['FilaResultado']
export type ModoBarrido = 'lognormal' | 'fijo'
export type ModoVista = ModoBarrido | 'ambos'

/** Realizaciones que ofrecen los barridos (las mismas que la app Streamlit anterior). */
export const OPCIONES_REALIZACIONES_BARRIDO = [100, 200, 300, 500, 1000, 2000] as const
export const SEMILLA_EXPERIMENTOS = 42

interface Seleccion {
  modo?: ModoVista
  realizaciones?: number
}

interface EstadoResultados {
  recalculados: Record<string, ResultadoTabla>
  /** Última selección de cada vista (modo y realizaciones), para encontrarla igual al volver. */
  selecciones: Record<string, Seleccion>
  guardar: (clave: string, r: ResultadoTabla) => void
  seleccionar: (vista: string, s: Seleccion) => void
}

export const useResultados = create<EstadoResultados>()((set) => ({
  recalculados: {},
  selecciones: {},
  guardar: (clave, r) => set((e) => ({ recalculados: { ...e.recalculados, [clave]: r } })),
  seleccionar: (vista, s) => set((e) => ({ selecciones: { ...e.selecciones, [vista]: { ...e.selecciones[vista], ...s } } })),
}))

/** Clave de un resultado recalculado: tipo de trabajo y todo lo que lo determina. */
export function claveResultado(...partes: (string | number | null | undefined)[]): string {
  return partes.map((p) => (p === null || p === undefined ? '-' : String(p))).join('|')
}

/** Resultado precalculado de un experimento; también lo pide la precarga del recorrido guiado. */
export function opcionesPrecalculo(clave: string, modo: ModoBarrido | null) {
  return queryOptions({
    queryKey: ['precalculo', clave, modo],
    queryFn: ({ signal }) =>
      datos(
        cliente.GET('/api/experimentos/{clave}', {
          params: { path: { clave }, query: modo ? { modo_polvo: modo } : {} },
          signal,
        }),
      ),
  })
}

export function usePrecalculo(clave: string, modo: ModoBarrido | null, activa = true) {
  return useQuery({ ...opcionesPrecalculo(clave, modo), enabled: activa })
}

export function opcionesValidacionMc(bits: number) {
  return queryOptions({
    queryKey: ['validacion-mc', bits],
    queryFn: ({ signal }) => datos(cliente.GET('/api/validacion', { params: { query: { bits } }, signal })),
  })
}

export function useValidacionMc(bits: number) {
  return useQuery(opcionesValidacionMc(bits))
}

export function opcionesCurvaAnalitica(minimo: number | null, maximo: number | null) {
  return queryOptions({
    queryKey: ['curva-analitica', minimo, maximo],
    queryFn: ({ signal }) =>
      datos(
        cliente.GET('/api/validacion/curva-analitica', {
          params: { query: { snr_db_min: minimo!, snr_db_max: maximo!, puntos: 160 } },
          signal,
        }),
      ),
    enabled: minimo !== null && maximo !== null && maximo > minimo,
  })
}

export function useCurvaAnalitica(minimo: number | null, maximo: number | null) {
  return useQuery(opcionesCurvaAnalitica(minimo, maximo))
}

export interface ResultadoElegido {
  resultado: ResultadoTabla
  origen: 'precalculado' | 'recalculado'
  /** El resultado mostrado corresponde a la selección (si no, falta recalcular). */
  coincide: boolean
}

/** Qué se muestra: lo recalculado para la selección, el precalculado si coincide, o el precalculado con aviso. */
export function elegirResultado(
  precalculado: ResultadoTabla | undefined,
  recalculado: ResultadoTabla | undefined,
  coincidePrecalculado: boolean,
): ResultadoElegido | null {
  if (recalculado) return { resultado: recalculado, origen: 'recalculado', coincide: true }
  if (precalculado) return { resultado: precalculado, origen: 'precalculado', coincide: coincidePrecalculado }
  return null
}
