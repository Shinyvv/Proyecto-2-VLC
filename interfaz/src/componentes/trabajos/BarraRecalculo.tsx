/**
 * Barra de recálculo de Experimentos, Región y Método (fase 1, 4.4): a la izquierda los controles
 * propios de la vista; a la derecha, de dónde sale el resultado mostrado y el botón Recalcular con
 * su tiempo estimado. Mientras calcula, el botón deja paso al progreso real con Cancelar.
 */

import { CircleX, OctagonX, RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from '@/componentes/ui/button'
import { Progress } from '@/componentes/ui/progress'
import { cn } from '@/lib/utils'
import { textoSegundos, type EstadoRecalculo } from '@/trabajos/progreso'

/**
 * Progreso de un trabajo con cancelar (componente propio: shadcn solo da la barra).
 * Puntos completados sobre el total y el tiempo que queda, estimado con el ritmo real.
 */
export function ProgresoTrabajo({ estado, alCancelar }: { estado: EstadoRecalculo; alCancelar: () => void }) {
  const porcentaje = estado.total > 0 ? (100 * estado.completados) / estado.total : 0
  const cancelando = estado.fase === 'cancelando'
  return (
    <div className="flex items-center gap-2" role="status" aria-live="polite">
      <Progress value={porcentaje} className="w-40" aria-label="Progreso del recálculo" />
      <span className="cifra text-xs text-muted-foreground">
        {estado.total > 0 ? `${estado.completados} / ${estado.total} puntos` : 'Preparando'}
        {cancelando ? ' · cancelando' : estado.restanteS !== null && ` · quedan ${textoSegundos(estado.restanteS)}`}
      </span>
      <Button variant="outline" size="sm" onClick={alCancelar} disabled={cancelando}>
        <CircleX aria-hidden />
        Cancelar
      </Button>
    </div>
  )
}

interface Props {
  controles?: ReactNode
  /** Origen del resultado que se ve, p. ej. "precalculado · 1000 realizaciones · semilla 42". */
  origen: ReactNode
  /** Aviso cuando lo que se ve no corresponde a la selección (falta recalcular). */
  aviso?: string | null
  estado: EstadoRecalculo
  enCurso: boolean
  estimacionS: number | null
  alRecalcular: () => void
  alCancelar: () => void
  deshabilitado?: boolean
  textoBoton?: string
  className?: string
}

export function BarraRecalculo({
  controles, origen, aviso, estado, enCurso, estimacionS, alRecalcular, alCancelar, deshabilitado, textoBoton = 'Recalcular', className,
}: Props) {
  return (
    <div className={cn('flex min-h-9 flex-wrap items-center gap-x-3 gap-y-1', className)}>
      {controles}
      <div className="ml-auto flex items-center gap-3">
        {!enCurso && (
          <p className="cifra text-right text-[11px] leading-4 text-muted-foreground">
            {origen}
            {aviso && <span className="block text-atencion">{aviso}</span>}
            {estado.fase === 'cancelado' && <span className="block">Cancelado: se mantiene el resultado anterior.</span>}
            {estado.fase === 'error' && (
              <span className="flex items-center justify-end gap-1 text-no-cumple" role="alert">
                <OctagonX className="size-3" aria-hidden />
                {estado.error ?? 'No se pudo recalcular.'}
              </span>
            )}
          </p>
        )}
        {enCurso ? (
          <ProgresoTrabajo estado={estado} alCancelar={alCancelar} />
        ) : (
          <Button variant="secondary" size="sm" onClick={alRecalcular} disabled={deshabilitado}>
            <RefreshCw aria-hidden />
            {textoBoton}
            {estimacionS !== null && <span className="cifra text-muted-foreground">· {textoSegundos(estimacionS)}</span>}
          </Button>
        )}
      </div>
    </div>
  )
}
