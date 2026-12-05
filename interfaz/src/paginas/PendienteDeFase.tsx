import { Construction } from 'lucide-react'
import type { ReactNode } from 'react'

import { Card, CardContent } from '@/componentes/ui/card'

interface Props {
  etiqueta: string
  titulo: string
  descripcion: string
  fase: number
  children?: ReactNode
}

/** Contenido provisional de una sección que se construye en una fase posterior. */
export function PendienteDeFase({ etiqueta, titulo, descripcion, fase, children }: Props) {
  return (
    <section className="mx-auto flex max-w-5xl flex-col gap-3 px-6 py-8">
      <p className="etiqueta-bloque">{etiqueta}</p>
      <h1 className="text-xl leading-7 font-semibold">{titulo}</h1>
      <p className="max-w-2xl text-muted-foreground">{descripcion}</p>
      <Card className="mt-2 border-dashed py-3">
        <CardContent className="flex items-center gap-2 px-4 text-muted-foreground">
          <Construction className="size-4 shrink-0" aria-hidden />
          Esta sección se construye en la fase {fase}.
        </CardContent>
      </Card>
      {children}
    </section>
  )
}
