/**
 * Cifras en vivo de cada conclusión: los puntos A y B (y los extra) con las mismas consultas que
 * Explorar, de modo que "Ver en Explorar" abre con el resultado ya en caché y con las mismas cifras.
 */

import { useQueries, useQuery } from '@tanstack/react-query'

import { opcionesCurva, opcionesPunto } from '@/explorar/consultas'
import type { Parametros } from '@/explorar/parametros'

import { cifrasDe, dato, describirEstados, estadosDe, type CifrasPunto, type EstadosDescritos } from './cifras'
import type { Recomendacion } from './contenido'

export interface CifrasConclusion {
  estados: { a: Parametros; b: Parametros } | null
  descritos: EstadosDescritos | null
  a: CifrasPunto | null
  b: CifrasPunto | null
  dato: string | null
  cargando: boolean
  error: Error | null
  reintentar: () => void
}

export function useCifrasConclusion(r: Recomendacion, base: Parametros | undefined): CifrasConclusion {
  const estados = base ? estadosDe(r, base) : null
  const extras = base ? (r.extra?.puntos ?? []).map((cambios) => ({ ...base, ...cambios })) : []

  const puntos = useQueries({
    queries: [estados?.a ?? null, estados?.b ?? null, ...extras].map((p) => opcionesPunto(p)),
  })
  // Sin curva (o sin base), la consulta queda inactiva y no cuenta
  const consultaCurva = useQuery(opcionesCurva(r.extra?.curvaDeB ? (estados?.b ?? null) : null))
  const curva = r.extra?.curvaDeB ? [consultaCurva] : []

  const todas = [...puntos, ...curva]
  const [pa, pb, ...resto] = puntos
  const a = pa.data ? cifrasDe(pa.data) : null
  const b = pb.data ? cifrasDe(pb.data) : null
  const listas = todas.every((c) => c.data !== undefined)

  return {
    estados,
    descritos: estados && base ? describirEstados(base, estados.a, estados.b) : null,
    a,
    b,
    dato:
      listas && estados && a && b
        ? dato(r, estados, { a, b }, {
            segura: curva[0]?.data?.distancia_maxima_segura,
            puntos: resto.map((c) => cifrasDe(c.data!)),
          })
        : null,
    cargando: todas.some((c) => c.isPending && c.fetchStatus !== 'idle') || base === undefined,
    error: todas.find((c) => c.error)?.error ?? null,
    reintentar: () => todas.filter((c) => c.error).forEach((c) => void c.refetch()),
  }
}
