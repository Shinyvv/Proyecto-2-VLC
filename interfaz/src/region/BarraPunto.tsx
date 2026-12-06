/**
 * Barra "Tu punto" de Región operativa: β y d del escenario de Explorar, si cae dentro o fuera de
 * la región segura (BER ≤ 10⁻³, F2) y la distancia máxima segura para su β, que sale siempre de la
 * curva frente a la distancia de su escenario (P8 C), no del mapa.
 */

import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router'

import { ESTADOS } from '@/componentes/estado/estados'
import { Button } from '@/componentes/ui/button'
import { Skeleton } from '@/componentes/ui/skeleton'
import { useCurva, useGeometriaApi, usePunto } from '@/explorar/consultas'
import { D_MAX_M, DZ_M, type Parametros } from '@/explorar/parametros'
import * as formato from '@/lib/formato'
import { cn } from '@/lib/utils'

type Segura = { distancia_m: number | null; estado: 'cruce' | 'corte_fov' | 'todo_seguro' | 'nada_seguro' }

function textoSegura(beta: string, s: Segura): string {
  const inicio = `Con β = ${beta}`
  switch (s.estado) {
    case 'cruce':
      return `${inicio}, la distancia máxima segura es ${formato.distancia(s.distancia_m, 1)}.`
    case 'corte_fov':
      return `${inicio}, la distancia máxima segura es ${formato.distancia(s.distancia_m, 1)}, limitada por el FOV.`
    case 'todo_seguro':
      return `${inicio}, la BER cumple 10⁻³ en todo el recorrido (hasta ${formato.distancia(D_MAX_M, 2)}).`
    case 'nada_seguro':
      return `${inicio}, la BER supera 10⁻³ ya desde la distancia mínima (${formato.distancia(DZ_M, 0)}).`
  }
}

export function BarraPunto({ parametros }: { parametros: Parametros }) {
  const punto = usePunto(parametros, false)
  const curva = useCurva(parametros, true)
  const geometria = useGeometriaApi(parametros)

  const beta = formato.beta(geometria.data?.beta_nominal_por_m ?? parametros.beta_por_m, 2)
  const estadoBer = punto.data?.estado.ber
  const dentro = estadoBer === 'cumple'
  const { icono: Icono, texto_color } = ESTADOS[dentro ? 'cumple' : 'no_cumple']

  return (
    <div className="flex items-center gap-5 rounded-lg border border-border bg-card px-4 py-2" aria-live="polite" data-presentacion="tu-punto">
      <p className="etiqueta-bloque shrink-0">Tu punto</p>
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5">
          <span className="cifra">
            β = {beta} · d = {formato.distancia(parametros.distancia_m)}
          </span>
          {estadoBer ? (
            <span className={cn('inline-flex items-center gap-1 font-medium', texto_color)}>
              <Icono className="size-4 shrink-0" aria-hidden />
              {dentro ? 'Dentro de la región segura' : 'Fuera de la región segura'}
              <span className="cifra font-normal text-muted-foreground">
                BER {formato.ber(punto.data?.metricas.ber_media)} · umbral 10⁻³
              </span>
            </span>
          ) : punto.error ? (
            <span className="text-muted-foreground">No se pudo calcular el punto: {punto.error.message}</span>
          ) : (
            <Skeleton className="h-4 w-56" />
          )}
        </div>
        {curva.data ? (
          <p className="text-xs text-muted-foreground">{textoSegura(beta, curva.data.distancia_maxima_segura)}</p>
        ) : curva.error ? (
          <p className="text-xs text-muted-foreground">No se pudo calcular la distancia máxima segura.</p>
        ) : (
          <Skeleton className="h-3.5 w-80" />
        )}
      </div>
      <Button asChild variant="outline" size="sm" className="ml-auto shrink-0">
        <Link to="/explorar">
          <ArrowLeft aria-hidden />
          Volver a Explorar
        </Link>
      </Button>
    </div>
  )
}
