/**
 * Datos derivados de Explorar, calculados una sola vez en ProveedorDatos y compartidos por contexto:
 * parámetros estrangulados, punto actual (y el de A), avisos, geometría y último estado válido.
 */

import { createContext, useContext } from 'react'

import type { Aviso, Esquemas } from '@/api/cliente'
import type { SalidaGeometria } from '@/lib/geometria'

import type { useGeometriaApi } from './consultas'
import type { Parametros } from './parametros'

export type RespuestaPunto = Esquemas['RespuestaPunto']
/** Tal como la devuelve openapi-fetch (las tuplas llegan como number[]). */
export type GeometriaApi = NonNullable<ReturnType<typeof useGeometriaApi>['data']>

export interface DatosExplorar {
  /** Parámetros de los controles (al instante). */
  parametros: Parametros
  /** Parámetros que se dibujan: los actuales o, si hay errores, los del último estado válido. */
  dibujados: Parametros
  /** Último punto calculado con éxito (se mantiene mientras se calcula el siguiente o hay errores). */
  punto: RespuestaPunto | undefined
  /** Parámetros que produjeron `punto`: cambian solo cuando llega un punto nuevo (CSV, curvas). */
  parametrosPunto: Parametros | undefined
  puntoA: RespuestaPunto | undefined
  /** Calculando un punto nuevo (para atenuar los resultados). */
  actualizando: boolean
  /** Hay errores de validación: se muestra el último estado válido atenuado. */
  invalido: boolean
  errores: Aviso[]
  avisos: Aviso[]
  geometria: SalidaGeometria
  geometriaA: SalidaGeometria | null
  geometriaApi: GeometriaApi | undefined
  errorPunto: Error | null
}

export const ContextoDatos = createContext<DatosExplorar | null>(null)

export function useDatos(): DatosExplorar {
  const datos = useContext(ContextoDatos)
  if (!datos) throw new Error('useDatos se usa dentro de ProveedorDatos')
  return datos
}
