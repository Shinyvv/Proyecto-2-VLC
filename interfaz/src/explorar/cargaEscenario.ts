/**
 * Cargar un escenario en Explorar, desde su barra, desde un experimento ("Abrir su configuración
 * en Explorar", P14) o desde una conclusión (comparación A/B sobre E0). Si hay cambios sin guardar,
 * pide confirmación (criterio de aceptación).
 * El diálogo es DialogoCargaEscenario; su texto se congela al abrirlo para que no cambie durante
 * la animación de cierre.
 */

import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'

import { useExplorar } from './almacen'
import { opcionesEscenario, useParametrosEscenario } from './consultas'
import { cambios, type Parametros } from './parametros'

export const ESCENARIO_INICIAL = 'E0'

interface Opciones {
  /** Cambios sobre el preset (por ejemplo, el modo de polvo elegido en el experimento). */
  ajuste?: Partial<Parametros>
  /**
   * Comparación A/B sobre el preset: B queda como estado actual y A fijado. La referencia sigue
   * siendo el preset, así que "Modificado" lista lo que B cambia y "Restablecer" vuelve al preset.
   */
  comparacion?: { a: Partial<Parametros>; b: Partial<Parametros> }
  /** Cómo se nombra lo que se carga en el diálogo de confirmación (por defecto, la clave). */
  nombre?: string
  /** Se llama tras cargar (por ejemplo, para navegar a Explorar). */
  despues?: () => void
}

export interface Confirmacion extends Opciones {
  clave: string
  desde: string
  n: number
}

export function useCargaEscenario() {
  const clienteQ = useQueryClient()
  const [parametros, referencia, cargarEscenario, cargarComparacion] = useExplorar(
    useShallow((s) => [s.parametros, s.referencia, s.cargarEscenario, s.cargarComparacion] as const),
  )
  const [confirmacion, setConfirmacion] = useState<Confirmacion | null>(null)
  const [abierto, setAbierto] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const modificado = parametros && referencia ? cambios(referencia, parametros) : []

  const cargar = async (clave: string, { ajuste, comparacion, despues }: Opciones = {}) => {
    setCargando(true)
    setError(null)
    try {
      const p = { ...(await clienteQ.fetchQuery(opcionesEscenario(clave))), ...ajuste }
      if (comparacion) cargarComparacion(p, { ...p, ...comparacion.a }, { ...p, ...comparacion.b })
      else cargarEscenario(p)
      despues?.()
    } catch (causa) {
      setError(causa instanceof Error ? causa.message : `No se pudo cargar ${clave}.`)
    } finally {
      setCargando(false)
    }
  }

  /** Carga `clave`, o pide confirmación si hay cambios respecto del escenario cargado. */
  const pedir = (clave: string, opciones: Opciones = {}) => {
    if (modificado.length > 0 && parametros) {
      setConfirmacion({ clave, desde: parametros.escenario, n: modificado.length, ...opciones })
      setAbierto(true)
    } else void cargar(clave, opciones)
  }

  const confirmar = () => {
    if (confirmacion) void cargar(confirmacion.clave, confirmacion)
  }

  return { pedir, cargando, error, modificado, dialogo: { abierto, setAbierto, confirmacion, confirmar } }
}

export type PropsDialogoCarga = ReturnType<typeof useCargaEscenario>['dialogo']

/**
 * Parámetros de Explorar, cargando E0 la primera vez. Lo usan Explorar y Región operativa (que marca
 * el punto actual): el estado vive en el almacén y se conserva entre secciones.
 */
export function useParametrosExplorar() {
  const parametros = useExplorar((s) => s.parametros)
  const cargarEscenario = useExplorar((s) => s.cargarEscenario)
  const inicial = useParametrosEscenario(ESCENARIO_INICIAL, parametros === null)

  useEffect(() => {
    if (parametros === null && inicial.data) cargarEscenario(inicial.data)
  }, [parametros, inicial.data, cargarEscenario])

  return { parametros, error: parametros ? null : inicial.error, reintentar: () => void inicial.refetch() }
}
