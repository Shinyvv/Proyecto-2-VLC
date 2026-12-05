/**
 * Texto de Supuestos y Referencias con sus marcas: `código` en mono, **negrita** y las etiquetas
 * [B], [S] y [D] como insignia con su significado en el tooltip.
 */

import { Badge } from '@/componentes/ui/badge'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/componentes/ui/tooltip'
import { cn } from '@/lib/utils'

import { TEXTO_ETIQUETA, type Etiqueta } from './contenido'

export function InsigniaEtiqueta({ etiqueta, className }: { etiqueta: Etiqueta; className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge variant="outline" className={cn('cifra h-4 rounded-sm border-borde-fuerte px-1 text-[10px] font-medium text-muted-foreground', className)}>
          {etiqueta.tipo}
          {etiqueta.matiz && ` ${etiqueta.matiz}`}
        </Badge>
      </TooltipTrigger>
      <TooltipContent>
        {TEXTO_ETIQUETA[etiqueta.tipo]}
        {etiqueta.matiz && ` (${etiqueta.matiz})`}
      </TooltipContent>
    </Tooltip>
  )
}

const MARCAS = /(`[^`]+`|\*\*[^*]+\*\*|\[[BSD]\])/g

export function TextoMarcado({ texto }: { texto: string }) {
  return (
    <>
      {texto.split(MARCAS).map((parte, i) => {
        if (parte.startsWith('`') && parte.endsWith('`') && parte.length > 1) {
          return (
            <code key={i} className="rounded-sm bg-muted px-1 py-px font-mono text-[0.92em] text-foreground">
              {parte.slice(1, -1)}
            </code>
          )
        }
        if (parte.startsWith('**') && parte.endsWith('**')) {
          return (
            <strong key={i} className="font-semibold text-foreground">
              {parte.slice(2, -2)}
            </strong>
          )
        }
        if (/^\[[BSD]\]$/.test(parte)) return <InsigniaEtiqueta key={i} etiqueta={{ tipo: parte[1] as Etiqueta['tipo'] }} className="mx-0.5 align-[1px]" />
        return parte
      })}
    </>
  )
}
