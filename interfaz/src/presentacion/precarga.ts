/**
 * Precarga del recorrido (prompt 6.7: cero esperas durante la demo). Al entrar se piden todas las
 * consultas de los diez estados con las mismas claves que usan las páginas, y los fragmentos de
 * código diferidos (páginas, escena 3D, Plotly). Las consultas tienen staleTime infinito: después,
 * cada paso se pinta desde la caché.
 */

import type { QueryClient } from '@tanstack/react-query'

import { opcionesEscenarios, opcionesExperimentos } from '@/api/consultas'
import { estadosDe } from '@/conclusiones/cifras'
import { ESCENARIO_BASE, RECOMENDACIONES } from '@/conclusiones/contenido'
import { opcionesCurva, opcionesEscenario, opcionesGeometria, opcionesPunto, opcionesValidacion } from '@/explorar/consultas'
import type { Parametros } from '@/explorar/parametros'
import {
  opcionesCurvaAnalitica, opcionesPrecalculo, opcionesValidacionMc, type ModoBarrido,
} from '@/experimentos/resultados'
import { BITS_PRECALCULO, puntosValidacion, rangoSnr } from '@/metodo/validacion'
import { opcionesDiferencias } from '@/region/consultas'

import { ESCENARIO_RECORRIDO, PASOS, parametrosPaso } from './guion'

type Tarea = () => Promise<unknown>

/** Fragmentos diferidos que abre el recorrido. */
const FRAGMENTOS: Tarea[] = [
  () => import('@/paginas/Explorar'),
  () => import('@/explorar/escena/Escena3D'),
  () => import('@/paginas/Experimento'),
  () => import('@/paginas/Region'),
  () => import('@/region/MapaRegion'),
  () => import('@/paginas/Metodo'),
  () => import('@/paginas/Conclusiones'),
]

const MODO_REGION: ModoBarrido = 'lognormal'

/** Consultas de un estado de Explorar (lo que pide su panel de Enlace y la escena). */
function tareasExplorar(c: QueryClient, p: Parametros): Tarea[] {
  return [
    () => c.fetchQuery(opcionesPunto(p)),
    () => c.fetchQuery(opcionesValidacion(p)),
    () => c.fetchQuery(opcionesGeometria(p)),
  ]
}

/** Todas las tareas a partir de E0 (la de E0 se hace antes, para tener la base). */
export function tareasRecorrido(c: QueryClient, base: Parametros, conclusiones: Parametros): Tarea[] {
  const tareas: Tarea[] = [...FRAGMENTOS, () => c.fetchQuery(opcionesEscenarios()), () => c.fetchQuery(opcionesExperimentos())]

  for (const paso of PASOS) {
    const p = parametrosPaso(paso, base)
    if (p) tareas.push(...tareasExplorar(c, p))
    if (paso.ruta === '/region' && p) {
      tareas.push(
        () => c.fetchQuery(opcionesCurva(p)),
        () => c.fetchQuery(opcionesDiferencias(p, MODO_REGION)),
        () => c.fetchQuery(opcionesPrecalculo('E5', MODO_REGION)),
        () => c.fetchQuery(opcionesPrecalculo('E2', MODO_REGION)),
      )
    }
    if (paso.experimento) {
      const { clave, modo } = paso.experimento
      tareas.push(() => c.fetchQuery(opcionesPrecalculo(clave, modo === 'fijo' ? 'fijo' : modo === null ? null : 'lognormal')))
    }
    if (paso.ruta === '/metodo') {
      // La curva semianalítica depende del rango de SNR de los puntos: va detrás de la validación
      tareas.push(async () => {
        const r = await c.fetchQuery(opcionesValidacionMc(BITS_PRECALCULO))
        const rango = rangoSnr(puntosValidacion(r.filas))
        if (rango) await c.fetchQuery(opcionesCurvaAnalitica(rango[0], rango[1]))
      })
    }
  }

  // Conclusiones: los puntos A, B y extra de cada recomendación, y la curva de B si la usa
  for (const r of RECOMENDACIONES) {
    const { a, b } = estadosDe(r, conclusiones)
    const extras = (r.extra?.puntos ?? []).map((cambios) => ({ ...conclusiones, ...cambios }))
    for (const p of [a, b, ...extras]) tareas.push(() => c.fetchQuery(opcionesPunto(p)))
    if (r.extra?.curvaDeB) tareas.push(() => c.fetchQuery(opcionesCurva(b)))
  }
  return tareas
}

/**
 * Ejecuta la precarga y avisa del progreso. Devuelve E0. Lanza el primer error: el recorrido no
 * empieza con datos a medias.
 */
export async function precargar(c: QueryClient, alAvanzar: (hechas: number, total: number) => void): Promise<Parametros> {
  const base = await c.fetchQuery(opcionesEscenario(ESCENARIO_RECORRIDO))
  const conclusiones = ESCENARIO_BASE === ESCENARIO_RECORRIDO ? base : await c.fetchQuery(opcionesEscenario(ESCENARIO_BASE))
  const tareas = tareasRecorrido(c, base, conclusiones)
  let hechas = 0
  alAvanzar(0, tareas.length)
  await Promise.all(
    tareas.map(async (t) => {
      await t()
      alAvanzar(++hechas, tareas.length)
    }),
  )
  return base
}
