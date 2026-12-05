import { Info, OctagonX, TriangleAlert } from 'lucide-react'

import type { Aviso } from '@/api/cliente'
import { TextoAviso } from '@/componentes/estado/TextoAviso'
import { cn } from '@/lib/utils'

const NIVELES = {
  error: { icono: OctagonX, clase: 'text-no-cumple', texto: 'Error' },
  warning: { icono: TriangleAlert, clase: 'text-atencion', texto: 'Aviso' },
  info: { icono: Info, clase: 'text-muted-foreground', texto: 'Nota' },
} as const

/**
 * Avisos de validación de un campo, justo debajo de su control (12 px, icono y color de estado).
 * Los avisos con comportamiento no intuitivo no se repiten aquí: los explica su tarjeta junto al dato.
 */
export function AvisosCampo({ avisos, campos }: { avisos: Aviso[]; campos: string[] }) {
  const propios = avisos.filter((a) => a.campo && campos.includes(a.campo) && !a.comportamiento)
  if (propios.length === 0) return null
  return (
    <ul className="mt-1 flex flex-col gap-1">
      {propios.map((a, i) => {
        const { icono: Icono, clase, texto } = NIVELES[a.nivel]
        return (
          <li key={i} className={cn('flex gap-1.5 text-xs leading-4', clase)}>
            <Icono className="mt-px size-3.5 shrink-0" aria-label={texto} />
            <span>
              <TextoAviso texto={a.mensaje} />
            </span>
          </li>
        )
      })}
    </ul>
  )
}
