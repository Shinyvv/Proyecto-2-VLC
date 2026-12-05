/** Consultas de Región operativa. */

import { useQuery } from '@tanstack/react-query'

import { cliente, datos } from '@/api/cliente'
import type { ModoBarrido } from '@/experimentos/resultados'
import type { Parametros } from '@/explorar/parametros'

/** En qué difiere el escenario de Explorar del mapa E5 en el modo elegido (además de β y d). */
export function useDiferencias(p: Parametros | null, modo: ModoBarrido, activa: boolean) {
  return useQuery({
    queryKey: ['region-diferencias', p, modo],
    queryFn: ({ signal }) =>
      datos(cliente.POST('/api/region/diferencias', { body: p!, params: { query: { modo_polvo: modo } }, signal })),
    enabled: p !== null && activa,
    retry: false,
  })
}
