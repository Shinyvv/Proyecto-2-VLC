import { ChevronDown, Lightbulb } from 'lucide-react'
import { useState } from 'react'

import { Alert, AlertDescription, AlertTitle } from '@/componentes/ui/alert'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/componentes/ui/collapsible'
import * as formato from '@/lib/formato'

export type Comportamiento = 'polvo_fijo' | 'bloqueo' | 'fov'

/** Datos del punto actual; en los experimentos (sin punto único) se omiten y el texto es general. */
interface Datos {
  p_b?: number
  i_bg_efectiva_ma?: number | null
  fov_grados?: number
}

const TEXTOS: Record<Comportamiento, (d: Datos) => { titulo: string; lineas: string; porque: string }> = {
  polvo_fijo: () => ({
    titulo: 'Con polvo fijo, el outage solo vale 0 o 1',
    lineas: 'Todas las realizaciones ven el mismo β: el enlace cae siempre o nunca. Usa lognormal o beta para ver una probabilidad gradual.',
    porque: 'El outage es la fracción de realizaciones con SNR bajo el umbral. Si β no fluctúa, la SNR es la misma en todas, así que esa fracción es 0 o 1. En planta el polvo fluctúa: son esas fluctuaciones las que cortan el enlace.',
  }),
  bloqueo: (d) => ({
    titulo: 'Con bloqueo, la BER no informa',
    lineas: `Vale 0.5 · p_b${d.p_b === undefined ? '' : ` = ${formato.numero(0.5 * d.p_b, 3)}`} por construcción: mientras está bloqueado, la BER es 0.5. Para el bloqueo, mira el outage.`,
    porque: 'Un obstáculo corta la línea de vista en una fracción p_b de las realizaciones. En ellas no llega potencia y el detector acierta la mitad de los bits al azar. La BER promedio queda dominada por esa mitad y apenas depende del resto del enlace.',
  }),
  fov: (d) => ({
    titulo: 'Un FOV mayor también capta más luz ambiental',
    lineas: `I_bg efectiva = ${formato.conUnidad(d.i_bg_efectiva_ma, 'mA', 2)} con FOV ${formato.angulo(d.fov_grados, 0)}: el ruido de fondo crece con (sin FOV / sin 60°)².`,
    porque: 'Ampliar el FOV evita que el LED salga del campo de visión al alejarse, pero reduce la ganancia del concentrador y deja entrar más luz ambiental. Por eso, en el centro de la nave, un FOV de 90° da menos SNR que uno de 60°.',
  }),
}

/**
 * Explicación de un comportamiento no intuitivo, justo debajo del dato afectado.
 * Un único componente para los tres casos (criterio de aceptación).
 */
export function TarjetaComportamiento({ tipo, datos = {} }: { tipo: Comportamiento; datos?: Datos }) {
  const [abierta, setAbierta] = useState(false)
  const { titulo, lineas, porque } = TEXTOS[tipo](datos)
  return (
    <Alert className="col-span-2 border-borde-fuerte" data-presentacion={`comportamiento-${tipo}`}>
      <Lightbulb aria-hidden />
      <AlertTitle>{titulo}</AlertTitle>
      <AlertDescription className="text-xs leading-4">
        <p>{lineas}</p>
        <Collapsible open={abierta} onOpenChange={setAbierta}>
          <CollapsibleTrigger className="mt-1 inline-flex items-center gap-1 rounded-sm text-foreground hover:underline">
            Por qué
            <ChevronDown className={abierta ? 'size-3 rotate-180' : 'size-3'} aria-hidden />
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-1">{porque}</CollapsibleContent>
        </Collapsible>
      </AlertDescription>
    </Alert>
  )
}
