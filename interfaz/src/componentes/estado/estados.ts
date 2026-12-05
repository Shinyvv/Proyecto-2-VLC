/** Icono, texto y clases de color de cada estado del enlace (nunca solo color). */

import { CircleCheck, OctagonX, TriangleAlert, type LucideIcon } from 'lucide-react'

import type { Estado } from '@/tema/tokens'

export const ESTADOS: Record<Estado, { icono: LucideIcon; texto: string; texto_color: string; borde: string; fondo: string }> = {
  cumple: { icono: CircleCheck, texto: 'Cumple', texto_color: 'text-cumple', borde: 'border-cumple/40', fondo: 'bg-cumple/8' },
  atencion: { icono: TriangleAlert, texto: 'Atención', texto_color: 'text-atencion', borde: 'border-atencion/40', fondo: 'bg-atencion/8' },
  no_cumple: { icono: OctagonX, texto: 'No cumple', texto_color: 'text-no-cumple', borde: 'border-no-cumple/40', fondo: 'bg-no-cumple/8' },
}
