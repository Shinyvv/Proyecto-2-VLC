/**
 * Recalcular: lanza uno o varios trabajos en la API, sigue su progreso por SSE (con sondeo de
 * respaldo si el flujo se corta), permite cancelar y devuelve los resultados al terminar.
 * Al desmontar la vista se cancelan los trabajos en curso: así no ocupan el proceso de cálculo.
 */

import { useCallback, useEffect, useRef, useState } from 'react'

import { cliente, datos, type Esquemas } from '@/api/cliente'

import { agregar, esFinal, faseFinal, INACTIVO, type EstadoRecalculo, type ProgresoTrabajo } from './progreso'

export type SolicitudTrabajo = Esquemas['SolicitudTrabajo']
export type ResultadoTabla = Esquemas['ResultadoTabla']
type EstadoDeTrabajo = Esquemas['EstadoDeTrabajo']

interface Sesion {
  ids: string[]
  progreso: Map<string, ProgresoTrabajo>
  inicio: number
  cancelando: boolean
  fuentes: EventSource[]
  temporizadores: number[]
}

/** Sigue un trabajo hasta su estado final. */
function seguir(sesion: Sesion, id: string, alCambiar: (e: EstadoDeTrabajo) => void): Promise<EstadoDeTrabajo> {
  return new Promise((resolver) => {
    const fuente = new EventSource(`/api/trabajos/${id}/eventos`)
    sesion.fuentes.push(fuente)
    const leer = (e: MessageEvent<string>) => JSON.parse(e.data) as EstadoDeTrabajo
    fuente.addEventListener('progreso', (e) => alCambiar(leer(e as MessageEvent<string>)))
    fuente.addEventListener('fin', (e) => {
      fuente.close()
      const final = leer(e as MessageEvent<string>)
      alCambiar(final)
      resolver(final)
    })
    // Si el flujo se corta, se pregunta cada medio segundo hasta el final
    fuente.onerror = () => {
      fuente.close()
      const sondear = async () => {
        try {
          const estado = await datos(cliente.GET('/api/trabajos/{id_trabajo}', { params: { path: { id_trabajo: id } } }))
          alCambiar(estado)
          if (esFinal(estado.estado)) {
            resolver(estado)
            return
          }
        } catch {
          // la API puede estar reiniciándose: se vuelve a intentar
        }
        sesion.temporizadores.push(window.setTimeout(() => void sondear(), 500))
      }
      void sondear()
    }
  })
}

function cancelarEnApi(ids: string[]): void {
  for (const id of ids) {
    void cliente.DELETE('/api/trabajos/{id_trabajo}', { params: { path: { id_trabajo: id } } }).catch(() => undefined)
  }
}

function cerrar(sesion: Sesion): void {
  sesion.fuentes.forEach((f) => f.close())
  sesion.temporizadores.forEach((t) => window.clearTimeout(t))
}

export function useRecalculo() {
  const [estado, setEstado] = useState<EstadoRecalculo>(INACTIVO)
  const sesion = useRef<Sesion | null>(null)

  useEffect(
    () => () => {
      const s = sesion.current
      if (!s) return
      cancelarEnApi(s.ids)
      cerrar(s)
      sesion.current = null
    },
    [],
  )

  const actualizar = useCallback((s: Sesion) => {
    if (sesion.current !== s) return
    setEstado(agregar([...s.progreso.values()], (performance.now() - s.inicio) / 1000, s.cancelando))
  }, [])

  /** Lanza las solicitudes; `alTerminar` recibe los resultados en el mismo orden. */
  const lanzar = useCallback(
    async (solicitudes: SolicitudTrabajo[], alTerminar: (resultados: ResultadoTabla[]) => void) => {
      if (sesion.current) return
      const s: Sesion = { ids: [], progreso: new Map(), inicio: performance.now(), cancelando: false, fuentes: [], temporizadores: [] }
      sesion.current = s
      setEstado({ ...INACTIVO, fase: 'en_curso' })
      try {
        for (const solicitud of solicitudes) {
          const t = await datos(cliente.POST('/api/trabajos', { body: solicitud }))
          s.ids.push(t.id)
          s.progreso.set(t.id, { estado: 'en_cola', completados: 0, total: t.total })
          if (s.cancelando) cancelarEnApi([t.id])
        }
        actualizar(s)
        const finales = await Promise.all(
          s.ids.map((id) =>
            seguir(s, id, (e) => {
              s.progreso.set(id, { estado: e.estado, completados: e.completados, total: e.total })
              actualizar(s)
            }),
          ),
        )
        if (sesion.current !== s) return
        const fase = faseFinal(finales.map((f) => f.estado))
        if (fase === 'terminado') {
          const resultados = await Promise.all(
            s.ids.map((id) => datos(cliente.GET('/api/trabajos/{id_trabajo}/resultado', { params: { path: { id_trabajo: id } } }))),
          )
          if (sesion.current !== s) return
          alTerminar(resultados)
        }
        const error = finales.find((f) => f.estado === 'error')?.error ?? null
        setEstado((e) => ({ ...e, fase, restanteS: null, error }))
      } catch (causa) {
        if (sesion.current === s) {
          cancelarEnApi(s.ids)
          setEstado({ ...INACTIVO, fase: 'error', error: causa instanceof Error ? causa.message : 'No se pudo recalcular.' })
        }
      } finally {
        cerrar(s)
        if (sesion.current === s) sesion.current = null
      }
    },
    [actualizar],
  )

  const cancelar = useCallback(() => {
    const s = sesion.current
    if (!s || s.cancelando) return
    s.cancelando = true
    cancelarEnApi(s.ids)
    actualizar(s)
  }, [actualizar])

  const enCurso = estado.fase === 'en_curso' || estado.fase === 'cancelando'
  return { estado, enCurso, lanzar, cancelar }
}
