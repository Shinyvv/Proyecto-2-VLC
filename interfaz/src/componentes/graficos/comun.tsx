/**
 * Piezas comunes de los gráficos (reglas de la fase 1, 8.4): título a la izquierda, CSV y PNG en
 * cada gráfico y tooltip con valores exactos. Ejes y referencias en ./ejes.
 */

import { Download, ImageDown } from 'lucide-react'
import { useRef, useState, type ReactNode, type RefObject } from 'react'

import { Button } from '@/componentes/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/componentes/ui/tooltip'
import { descargarPng } from '@/lib/descargas'
import { cn } from '@/lib/utils'

/** Descarga el PNG del nodo (se lee al pulsar, no durante el render). */
async function descargarNodo(nodo: RefObject<HTMLDivElement | null>, nombre: string): Promise<void> {
  const elemento = nodo.current
  if (elemento) await descargarPng(elemento, nombre)
}

interface FilaTooltip {
  nombre: string
  valor: string
  color?: string
}

/** Contenido de tooltip con los valores exactos ya formateados. */
export function CajaTooltip({ titulo, filas }: { titulo: string; filas: FilaTooltip[] }) {
  return (
    <div className="rounded-md border border-borde-fuerte bg-popover px-2.5 py-1.5 text-xs shadow-flotante">
      <p className="cifra mb-0.5 text-muted-foreground">{titulo}</p>
      {filas.map((f) => (
        <p key={f.nombre} className="flex items-center gap-1.5">
          {f.color && <span className="size-2 rounded-[2px]" style={{ background: f.color }} aria-hidden />}
          <span className="text-muted-foreground">{f.nombre}</span>
          <span className="cifra ml-auto pl-3">{f.valor}</span>
        </p>
      ))}
    </div>
  )
}

interface MarcoProps {
  titulo: string
  /** Descarga del CSV con los datos del gráfico; si falta, no hay botón. */
  alDescargarCsv?: () => Promise<void> | void
  nombrePng: string
  /** PNG propio (Plotly lo genera él mismo, también la superficie WebGL); por defecto, html-to-image. */
  alDescargarPng?: () => Promise<void>
  acciones?: ReactNode
  className?: string
  children: ReactNode
}

/** Título a la izquierda y botones CSV y PNG a la derecha. */
export function MarcoGrafico({ titulo, alDescargarCsv, nombrePng, alDescargarPng, acciones, className, children }: MarcoProps) {
  const nodo = useRef<HTMLDivElement>(null)
  const [ocupado, setOcupado] = useState(false)
  const [fallo, setFallo] = useState(false)
  const ejecutar = async (f: () => Promise<void> | void) => {
    setOcupado(true)
    setFallo(false)
    try {
      await f()
    } catch {
      setFallo(true)
    } finally {
      setOcupado(false)
    }
  }
  return (
    <section ref={nodo} className={cn('flex flex-col gap-1', className)} aria-label={titulo}>
      <div className="flex h-6 items-center gap-1">
        <h3 className="truncate text-xs font-semibold">{titulo}</h3>
        <div className="ml-auto flex items-center" data-sin-png>
          {fallo && (
            <span className="mr-1 text-[11px] text-no-cumple" role="alert">
              No se pudo descargar
            </span>
          )}
          {acciones}
          {alDescargarCsv && (
            <BotonIcono texto="Descargar CSV" icono={<Download />} onClick={() => void ejecutar(alDescargarCsv)} deshabilitado={ocupado} />
          )}
          <BotonIcono
            texto="Descargar PNG"
            icono={<ImageDown />}
            deshabilitado={ocupado}
            onClick={() => void ejecutar(alDescargarPng ?? (() => descargarNodo(nodo, nombrePng)))}
          />
        </div>
      </div>
      {children}
    </section>
  )
}

export function BotonIcono({ texto, icono, onClick, deshabilitado }: { texto: string; icono: ReactNode; onClick: () => void; deshabilitado?: boolean }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon-xs" onClick={onClick} disabled={deshabilitado} aria-label={texto} className="text-muted-foreground">
          {icono}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{texto}</TooltipContent>
    </Tooltip>
  )
}
