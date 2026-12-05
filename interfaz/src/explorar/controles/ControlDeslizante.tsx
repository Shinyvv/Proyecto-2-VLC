import { useId, type ReactNode } from 'react'

import type { Aviso } from '@/api/cliente'
import { Label } from '@/componentes/ui/label'
import { Slider } from '@/componentes/ui/slider'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/componentes/ui/tooltip'

import { useExplorar } from '../almacen'
import { AvisosCampo } from './AvisosCampo'

interface Props {
  campo: string
  etiqueta: string
  ayuda: string
  valor: number
  min: number
  max: number
  paso: number
  lectura: string
  alCambiar: (v: number) => void
  avisos: Aviso[]
  /** Línea extra bajo el deslizador (p. ej., "T_j = 85 °C"). */
  nota?: ReactNode
  /** Contenido entre el deslizador y los avisos (p. ej., marcas). */
  children?: ReactNode
}

/** Etiqueta con ayuda accesible por foco (Tooltip, no el atributo title). */
export function EtiquetaControl({ id, etiqueta, ayuda, lectura }: { id: string; etiqueta: string; ayuda: string; lectura?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <Tooltip>
        <TooltipTrigger asChild>
          <Label htmlFor={id} className="cursor-help text-xs font-normal text-muted-foreground underline decoration-dotted underline-offset-2">
            {etiqueta}
          </Label>
        </TooltipTrigger>
        <TooltipContent side="right" className="max-w-64">{ayuda}</TooltipContent>
      </Tooltip>
      {lectura !== undefined && <span className="cifra text-xs text-foreground">{lectura}</span>}
    </div>
  )
}

/**
 * Deslizador de un parámetro. Un arrastre completo es un solo paso de deshacer; con teclado,
 * cada pulsación es un paso.
 */
export function ControlDeslizante({ campo, etiqueta, ayuda, valor, min, max, paso, lectura, alCambiar, avisos, nota, children }: Props) {
  const id = useId()
  const iniciarArrastre = useExplorar((s) => s.iniciarArrastre)
  const terminarArrastre = useExplorar((s) => s.terminarArrastre)

  return (
    <div className="flex flex-col gap-1.5">
      <EtiquetaControl id={id} etiqueta={etiqueta} ayuda={ayuda} lectura={lectura} />
      <Slider
        id={id}
        min={min}
        max={max}
        step={paso}
        value={[Math.min(max, Math.max(min, valor))]}
        onValueChange={([v]) => alCambiar(v)}
        onPointerDown={iniciarArrastre}
        onValueCommit={terminarArrastre}
        onLostPointerCapture={terminarArrastre}
        aria-label={etiqueta}
        aria-valuetext={lectura}
        className="py-1"
        data-campo={campo}
      />
      {children}
      {nota && <p className="cifra text-xs text-muted-foreground">{nota}</p>}
      <AvisosCampo avisos={avisos} campos={[campo]} />
    </div>
  )
}
