/**
 * Barra del modo presentación (fase 1, 4.7): Card flotante abajo con "3 / 7 · título", la frase del
 * paso y [<] [>] [Salir]. Flechas (o AvPág y RePág de un mando de presentaciones) para moverse y Esc
 * para salir. Al entrar precarga todo el recorrido con su progreso; luego cada paso es instantáneo.
 * Va dentro del marco, debajo del área principal: no tapa la sección, que se encoge para dejarle sitio.
 */

import { useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, LoaderCircle, RotateCw, X } from 'lucide-react'
import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'

import { Badge } from '@/componentes/ui/badge'
import { Button } from '@/componentes/ui/button'
import { Card } from '@/componentes/ui/card'
import { Progress } from '@/componentes/ui/progress'
import { Skeleton } from '@/componentes/ui/skeleton'

import { aplicarPaso, terminar } from './almacen'
import { useCifrasPaso } from './cifras'
import { usePresentacion } from './estado'
import { Foco } from './Foco'
import { PASOS, TOTAL_PASOS } from './guion'
import { precargar } from './precarga'

const SIGUIENTE = new Set(['ArrowRight', 'PageDown'])
const ANTERIOR = new Set(['ArrowLeft', 'PageUp'])

function editable(destino: EventTarget | null): boolean {
  if (!(destino instanceof HTMLElement)) return false
  return destino.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(destino.tagName) || destino.getAttribute('role') === 'slider'
}

/** Un diálogo, menú o desplegable abierto se queda con su Esc. */
function hayCapaAbierta(): boolean {
  return document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [data-radix-popper-content-wrapper]') !== null
}

function mover(delta: number) {
  const { fase, indice } = usePresentacion.getState()
  if (fase !== 'activo') return
  const nuevo = Math.min(PASOS.length - 1, Math.max(0, indice + delta))
  if (nuevo !== indice) usePresentacion.setState({ indice: nuevo })
}

function Preparando() {
  const { progreso, error } = usePresentacion()
  const porcentaje = progreso.total ? (100 * progreso.hechas) / progreso.total : 0
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2" role="status">
      {error ? (
        <>
          <p className="font-semibold text-no-cumple">No se pudo preparar el recorrido</p>
          <p className="text-xs text-muted-foreground">{error}</p>
        </>
      ) : (
        <>
          <p className="flex items-center gap-2 font-semibold">
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
            Preparando el recorrido
            <span className="cifra font-normal text-muted-foreground">
              {progreso.hechas} / {progreso.total || '…'}
            </span>
          </p>
          <Progress value={porcentaje} aria-label="Progreso de la precarga" />
          <p className="text-xs text-muted-foreground">Se calculan ahora los diez estados para que la demo no tenga esperas.</p>
        </>
      )}
    </div>
  )
}

function Paso() {
  const indice = usePresentacion((s) => s.indice)
  const base = usePresentacion((s) => s.base)
  const paso = PASOS[indice]
  const frase = paso.frase(useCifrasPaso(paso, base))
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <p className="flex items-center gap-2 text-[15px] leading-5">
        <span className="cifra font-semibold">
          {paso.numero} / {TOTAL_PASOS}
        </span>
        <span className="text-texto-tenue" aria-hidden>
          ·
        </span>
        <span className="font-semibold">{paso.titulo}</span>
        {paso.sub && (
          <Badge variant="outline" className="cifra border-borde-fuerte font-normal text-muted-foreground">
            {paso.sub[0]} de {paso.sub[1]}
          </Badge>
        )}
      </p>
      {frase ? (
        <p className="text-lg leading-7 text-pretty" aria-live="polite">
          {frase}
        </p>
      ) : (
        <Skeleton className="my-1.5 h-4 w-[560px] max-w-full" />
      )}
    </div>
  )
}

export default function BarraPresentacion() {
  const fase = usePresentacion((s) => s.fase)
  const indice = usePresentacion((s) => s.indice)
  const base = usePresentacion((s) => s.base)
  const error = usePresentacion((s) => s.error)
  const clienteQ = useQueryClient()
  const navegar = useNavigate()
  const { pathname } = useLocation()

  const salir = () => {
    const ruta = terminar()
    if (ruta) void navegar(ruta)
  }

  // Marca del documento: oculta los controles secundarios y agranda cifras y trazos (index.css)
  useEffect(() => {
    document.documentElement.dataset.presentando = ''
    return () => {
      delete document.documentElement.dataset.presentando
    }
  }, [])

  // Precarga
  useEffect(() => {
    if (fase !== 'preparando' || error) return undefined
    let vivo = true
    precargar(clienteQ, (hechas, total) => {
      if (vivo) usePresentacion.setState({ progreso: { hechas, total } })
    })
      .then((b) => {
        if (vivo) usePresentacion.setState({ fase: 'activo', base: b, indice: 0 })
      })
      .catch((causa: unknown) => {
        if (vivo) usePresentacion.setState({ error: causa instanceof Error ? causa.message : 'Error desconocido.' })
      })
    return () => {
      vivo = false
    }
  }, [fase, error, clienteQ])

  // Cada paso: almacenes, ruta y scroll arriba
  useEffect(() => {
    if (fase !== 'activo' || !base) return
    const paso = PASOS[indice]
    aplicarPaso(paso, base)
    if (window.location.pathname !== paso.ruta) {
      void navegar(paso.ruta)
      document.querySelector('main')?.scrollTo({ top: 0 })
    }
  }, [fase, base, indice, navegar])

  // Teclado: en captura, antes que la escena 3D (que mueve el receptor con las flechas)
  useEffect(() => {
    const alPulsar = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'Escape') {
        if (hayCapaAbierta()) return
        e.preventDefault()
        e.stopPropagation()
        const ruta = terminar()
        if (ruta) void navegar(ruta)
        return
      }
      if (editable(e.target)) return
      const delta = SIGUIENTE.has(e.key) ? 1 : ANTERIOR.has(e.key) ? -1 : 0
      if (delta === 0) return
      e.preventDefault()
      e.stopPropagation()
      mover(delta)
    }
    window.addEventListener('keydown', alPulsar, true)
    return () => window.removeEventListener('keydown', alPulsar, true)
  }, [navegar])

  const activo = fase === 'activo'
  const paso = PASOS[indice]
  // Solo se resalta cuando la sección del paso ya está en pantalla
  const enRuta = activo && pathname.toLowerCase() === paso.ruta.toLowerCase()

  return (
    <>
      {enRuta && <Foco claves={paso.resaltado} />}
      <div className="relative z-50 shrink-0 px-4 pt-1.5 pb-3" role="region" aria-label="Recorrido guiado">
        <Card className="flex-row items-center gap-5 border border-borde-fuerte px-5 py-3 shadow-(--shadow-flotante) ring-0">
          {activo ? <Paso /> : <Preparando />}
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <div className="flex items-center gap-2">
              {error ? (
                <Button variant="outline" size="sm" onClick={() => usePresentacion.setState({ error: null, progreso: { hechas: 0, total: 0 } })}>
                  <RotateCw aria-hidden />
                  Reintentar
                </Button>
              ) : (
                <>
                  <Button variant="outline" size="icon" onClick={() => mover(-1)} disabled={!activo || indice === 0} aria-label="Paso anterior">
                    <ChevronLeft />
                  </Button>
                  <Button size="icon" onClick={() => mover(1)} disabled={!activo || indice === PASOS.length - 1} aria-label="Paso siguiente">
                    <ChevronRight />
                  </Button>
                </>
              )}
              <Button variant="ghost" onClick={salir}>
                <X aria-hidden />
                Salir
              </Button>
            </div>
            <p className="text-[11px] leading-4 text-texto-tenue">
              {activo && indice === PASOS.length - 1 ? 'Fin del recorrido · Esc para salir' : 'Flechas para avanzar · Esc para salir'}
            </p>
          </div>
        </Card>
      </div>
    </>
  )
}
