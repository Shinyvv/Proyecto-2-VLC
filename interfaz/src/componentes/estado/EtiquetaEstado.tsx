import { cn } from '@/lib/utils'
import type { Estado } from '@/tema/tokens'

import { ESTADOS } from './estados'

/** Estado con icono y texto: nunca solo color. */
export function EtiquetaEstado({ estado, className }: { estado: Estado; className?: string }) {
  const { icono: Icono, texto, texto_color } = ESTADOS[estado]
  return (
    <span className={cn('inline-flex items-center gap-1 font-medium', texto_color, className)}>
      <Icono className="size-3.5 shrink-0" aria-hidden />
      {texto}
    </span>
  )
}
