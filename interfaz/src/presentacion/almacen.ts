/**
 * Entrada, pasos y salida del modo presentación (el estado vive en estado.ts). Al entrar se guarda lo que el
 * usuario tenía (Explorar con su historial, Región, Método, las selecciones de los experimentos y la
 * ruta) y al salir se repone (decisión de la fase 7). Mientras dura, el historial de Explorar queda en
 * pausa: los pasos del recorrido no se apilan en deshacer.
 */

import { CAPAS, useExplorar, type Capa, type EstadoExplorar } from '@/explorar/almacen'
import type { Parametros } from '@/explorar/parametros'
import { useResultados } from '@/experimentos/resultados'
import { useMetodo } from '@/metodo/estado'
import { BITS_PRECALCULO, SEMILLA_PRECALCULO } from '@/metodo/validacion'
import { useRegion } from '@/region/estado'

import { usePresentacion } from './estado'
import { parametrosPaso, type Paso } from './guion'

const CAMPOS_EXPLORAR = [
  'parametros', 'referencia', 'comparacionA', 'camara', 'capas', 'betaExtendido',
  'izquierdoPlegado', 'derechoPlegado', 'pestana', 'detalle',
] as const satisfies readonly (keyof EstadoExplorar)[]

type FotoExplorar = Pick<EstadoExplorar, (typeof CAMPOS_EXPLORAR)[number]>
type Temporal = ReturnType<typeof useExplorar.temporal.getState>

interface Guardado {
  explorar: FotoExplorar
  historial: Pick<Temporal, 'pastStates' | 'futureStates'>
  region: Pick<ReturnType<typeof useRegion.getState>, 'fuente' | 'vista' | 'modo' | 'realizaciones'>
  metodo: Pick<ReturnType<typeof useMetodo.getState>, 'pestana' | 'bits' | 'semilla'>
  selecciones: ReturnType<typeof useResultados.getState>['selecciones']
  ruta: string
}

function fotografiar(ruta: string): Guardado {
  const e = useExplorar.getState()
  const t = useExplorar.temporal.getState()
  const r = useRegion.getState()
  const m = useMetodo.getState()
  return {
    explorar: Object.fromEntries(CAMPOS_EXPLORAR.map((c) => [c, e[c]])) as FotoExplorar,
    historial: { pastStates: t.pastStates, futureStates: t.futureStates },
    region: { fuente: r.fuente, vista: r.vista, modo: r.modo, realizaciones: r.realizaciones },
    metodo: { pestana: m.pestana, bits: m.bits, semilla: m.semilla },
    selecciones: useResultados.getState().selecciones,
    ruta,
  }
}

/** Empieza la preparación: guarda el estado del usuario y pausa el historial de Explorar. */
export function empezar(ruta: string) {
  if (usePresentacion.getState().fase !== 'inactivo') return
  const guardado = fotografiar(ruta)
  useExplorar.temporal.getState().pause()
  usePresentacion.setState({ fase: 'preparando', indice: 0, progreso: { hechas: 0, total: 0 }, error: null, base: null, guardado })
}

/**
 * Repone lo guardado y devuelve la ruta en la que estaba el usuario. El historial se repone antes de
 * reanudarlo y los parámetros sin registrar: deshacer sigue donde lo dejó.
 */
export function terminar(): string | null {
  const guardado = usePresentacion.getState().guardado as Guardado | null
  if (guardado) {
    useExplorar.setState(guardado.explorar)
    useExplorar.temporal.setState(guardado.historial)
    useRegion.setState(guardado.region)
    useMetodo.setState(guardado.metodo)
    useResultados.setState({ selecciones: guardado.selecciones })
  }
  useExplorar.temporal.getState().resume()
  usePresentacion.setState({ fase: 'inactivo', indice: 0, error: null, base: null, guardado: null })
  return guardado?.ruta ?? null
}

function capasDe(activas: Capa[]): Record<Capa, boolean> {
  return Object.fromEntries(CAPAS.map(({ clave }) => [clave, activas.includes(clave)])) as Record<Capa, boolean>
}

/** Pone los almacenes como pide el paso (la navegación la hace quien llama). */
export function aplicarPaso(paso: Paso, base: Parametros) {
  const p = parametrosPaso(paso, base)
  if (p && paso.explorar) {
    useExplorar.setState({
      parametros: p,
      referencia: base,
      comparacionA: null,
      camara: paso.explorar.camara,
      capas: capasDe(paso.explorar.capas),
      betaExtendido: false,
      izquierdoPlegado: false,
      derechoPlegado: false,
      pestana: 'enlace',
      detalle: 'perdidas',
    })
  }
  if (paso.experimento) {
    const { clave, modo } = paso.experimento
    // Sin realizaciones elegidas: se ve el precalculado
    useResultados.setState((s) => ({ selecciones: { ...s.selecciones, [clave]: modo ? { modo } : {} } }))
  }
  if (paso.ruta === '/region') useRegion.setState({ fuente: 'e5', vista: '2d', modo: 'lognormal', realizaciones: null })
  if (paso.ruta === '/metodo') useMetodo.setState({ pestana: 'validacion', bits: BITS_PRECALCULO, semilla: SEMILLA_PRECALCULO })
}
