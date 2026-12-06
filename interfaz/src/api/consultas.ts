/**
 * Consultas de TanStack Query sobre la API. Los hooks llevan el prefijo `use` que exige React;
 * el resto del nombre va en español.
 */

import { QueryClient, queryOptions, useQuery } from '@tanstack/react-query'

import { cliente, datos, ErrorApi } from './cliente'

export const clienteConsultas = new QueryClient({
  defaultOptions: {
    queries: {
      // Los datos de escenarios y precálculos no cambian mientras la app está abierta
      staleTime: Number.POSITIVE_INFINITY,
      refetchOnWindowFocus: false,
      retry: (intentos, error) => !(error instanceof ErrorApi && error.sinConexion) && intentos < 1,
    },
  },
})

export const claves = {
  salud: ['salud'] as const,
  escenarios: ['escenarios'] as const,
  experimentos: ['experimentos'] as const,
}

/** Estado de la API local. Si no responde, se vuelve a probar cada 5 s. */
export function useSalud() {
  return useQuery({
    queryKey: claves.salud,
    queryFn: ({ signal }) => datos(cliente.GET('/api/salud', { signal })),
    staleTime: 0,
    retry: false,
    refetchInterval: (consulta) => (consulta.state.status === 'error' ? 5000 : false),
  })
}

export function opcionesEscenarios() {
  return queryOptions({
    queryKey: claves.escenarios,
    queryFn: ({ signal }) => datos(cliente.GET('/api/escenarios', { signal })),
  })
}

export function useEscenarios() {
  return useQuery(opcionesEscenarios())
}

export function opcionesExperimentos() {
  return queryOptions({
    queryKey: claves.experimentos,
    queryFn: ({ signal }) => datos(cliente.GET('/api/experimentos', { signal })),
  })
}

export function useExperimentos() {
  return useQuery(opcionesExperimentos())
}
