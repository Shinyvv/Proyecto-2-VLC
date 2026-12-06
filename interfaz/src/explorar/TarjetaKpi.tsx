import { ArrowDown, ArrowUp, Equal } from 'lucide-react'
import type { ReactNode } from 'react'

import { EtiquetaEstado } from '@/componentes/estado/EtiquetaEstado'
import { ESTADOS } from '@/componentes/estado/estados'
import { Card } from '@/componentes/ui/card'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/componentes/ui/tooltip'
import { cn } from '@/lib/utils'
import type { Estado } from '@/tema/tokens'

import type { Diferencia } from './comparacion'

interface Props {
  etiqueta: string
  valor: string
  /** Línea secundaria en mono: IC, objetivo, umbral... */
  detalle?: ReactNode
  estado?: Estado | null
  ayuda?: string
  /** Comparar A/B: valor de A y diferencia de B respecto de A. */
  valorA?: string
  diferencia?: Diferencia | null
  className?: string
  /** Marca para el foco del recorrido guiado (`data-presentacion`). */
  marca?: string
}

const ICONOS_DIFERENCIA = { sube: ArrowUp, baja: ArrowDown, igual: Equal }
const COLOR_VALORACION = { mejor: 'text-cumple', peor: 'text-no-cumple', igual: 'text-muted-foreground' }
const TEXTO_VALORACION = { mejor: 'mejora', peor: 'empeora', igual: 'sin cambio' }

/**
 * Tarjeta de métrica con estado, línea de detalle y comparación A/B.
 * Propia (fase 1, 5.2): shadcn no tiene tarjeta de métrica con estado, IC y comparación.
 */
export function TarjetaKpi({ etiqueta, valor, detalle, estado, ayuda, valorA, diferencia, className, marca }: Props) {
  const colores = estado ? ESTADOS[estado] : null
  const IconoDif = diferencia ? ICONOS_DIFERENCIA[diferencia.direccion] : null

  const cabecera = <p className="etiqueta-bloque">{etiqueta}</p>
  return (
    <Card className={cn('gap-1 rounded-lg px-3 py-2.5', colores && [colores.borde, colores.fondo], className)} data-presentacion={marca}>
      {ayuda ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <span tabIndex={0} className="self-start rounded-sm">
              {cabecera}
            </span>
          </TooltipTrigger>
          <TooltipContent className="max-w-64">{ayuda}</TooltipContent>
        </Tooltip>
      ) : (
        cabecera
      )}

      {valorA !== undefined ? (
        <div className="flex flex-col">
          <span className="cifra flex items-baseline gap-1.5 truncate text-xs leading-4 text-muted-foreground">
            <span className="w-2.5 text-texto-tenue">A</span>
            {valorA}
          </span>
          <span className="cifra flex items-center gap-1.5 truncate text-lg leading-6 font-medium">
            <span className="w-2.5 text-xs text-texto-tenue">B</span>
            {valor}
            {IconoDif && diferencia && (
              <IconoDif
                className={cn('size-3.5 shrink-0', COLOR_VALORACION[diferencia.valoracion])}
                aria-label={TEXTO_VALORACION[diferencia.valoracion]}
              />
            )}
          </span>
        </div>
      ) : (
        <p className="cifra valor-kpi text-[22px] leading-7 font-medium">{valor}</p>
      )}

      {detalle && <p className="cifra truncate text-xs leading-4 text-muted-foreground">{detalle}</p>}
      {estado && <EtiquetaEstado estado={estado} className="text-xs" />}
    </Card>
  )
}
