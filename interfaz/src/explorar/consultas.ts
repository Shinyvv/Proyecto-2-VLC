/**
 * Consultas de Explorar. El punto se pide estrangulado (como mucho cada 150 ms, cancelando la
 * petición anterior) y, durante un arrastre, en vista previa con 1000 realizaciones como máximo (P11).
 * Las curvas y la geometría de la API no dependen de la distancia, así que se piden con una
 * distancia fija: arrastrar el receptor no las repite y el servidor acierta en su caché.
 */

import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'

import { cliente, datos } from '@/api/cliente'

import { DZ_M, sinDistancia, type Parametros } from './parametros'

export const ESPERA_MS = 150

/** Devuelve el valor como mucho cada `ms` (primero al instante y siempre el último). */
export function useEstrangulado<T>(valor: T, ms: number = ESPERA_MS): T {
  const [salida, setSalida] = useState(valor)
  const ultimaVez = useRef(0)
  const clave = JSON.stringify(valor)

  useEffect(() => {
    // Cada valor nuevo relanza el efecto y cancela el temporizador anterior: `valor` es siempre el último
    const espera = ultimaVez.current + ms - performance.now()
    const aplicar = () => {
      ultimaVez.current = performance.now()
      setSalida(valor)
    }
    if (espera <= 0) {
      aplicar()
      return undefined
    }
    const temporizador = window.setTimeout(aplicar, espera)
    return () => window.clearTimeout(temporizador)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- la clave resume el valor
  }, [clave, ms])

  return salida
}

/** Parámetros de un escenario de partida; también para `fetchQuery` al cambiar de escenario. */
export function opcionesEscenario(clave: string) {
  return queryOptions({
    queryKey: ['escenario', clave],
    queryFn: ({ signal }) =>
      datos(cliente.GET('/api/escenarios/{clave}/parametros', { params: { path: { clave } }, signal })),
  })
}

export function useParametrosEscenario(clave: string, activa = true) {
  return useQuery({ ...opcionesEscenario(clave), enabled: activa })
}

/** Punto de unos parámetros. También lo piden Conclusiones, que así dejan el resultado en caché. */
export function opcionesPunto(p: Parametros | null, vistaPrevia = false) {
  return queryOptions({
    queryKey: ['punto', p, vistaPrevia],
    queryFn: ({ signal }) =>
      datos(cliente.POST('/api/punto', { body: p!, params: { query: { vista_previa: vistaPrevia } }, signal })),
    enabled: p !== null,
    retry: false,
  })
}

export function usePunto(p: Parametros | null, vistaPrevia: boolean) {
  return useQuery({ ...opcionesPunto(p, vistaPrevia), placeholderData: keepPreviousData })
}

export function opcionesValidacion(p: Parametros | null) {
  return queryOptions({
    queryKey: ['validacion', p],
    queryFn: ({ signal }) => datos(cliente.POST('/api/validar', { body: p!, signal })),
    enabled: p !== null,
    retry: false,
  })
}

export function useValidacion(p: Parametros | null) {
  return useQuery({ ...opcionesValidacion(p), placeholderData: keepPreviousData })
}

/** Geometría de la API (no depende de la distancia de `p`). */
export function opcionesGeometria(p: Parametros | null) {
  const fija = p && sinDistancia(p, DZ_M)
  return queryOptions({
    queryKey: ['geometria', fija],
    queryFn: ({ signal }) => datos(cliente.POST('/api/geometria', { body: fija!, signal })),
    enabled: fija !== null,
    retry: false,
  })
}

export function useGeometriaApi(p: Parametros | null) {
  return useQuery({ ...opcionesGeometria(p), placeholderData: keepPreviousData })
}

/** Curva frente a la distancia (no depende de la distancia de `p`). También la piden Conclusiones. */
export function opcionesCurva(p: Parametros | null) {
  const fija = p && sinDistancia(p, DZ_M)
  return queryOptions({
    queryKey: ['curva', fija],
    queryFn: ({ signal }) => datos(cliente.POST('/api/curva', { body: fija!, signal })),
    enabled: fija !== null,
    retry: false,
  })
}

export function useCurva(p: Parametros | null, activa: boolean) {
  const opciones = opcionesCurva(p)
  return useQuery({ ...opciones, enabled: opciones.enabled && activa, placeholderData: keepPreviousData })
}
