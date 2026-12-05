import { Info } from 'lucide-react'
import type { ReactNode } from 'react'

import { Alert, AlertDescription } from '@/componentes/ui/alert'
import { cn } from '@/lib/utils'

/**
 * Aviso de alcance (sección 5 del prompt): la vista usa su propia configuración y los ajustes de
 * Explorar no se aplican. Neutro, sin color de estado.
 */
export function AlertaAlcance({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <Alert className={cn('border-borde-fuerte py-2', className)}>
      <Info aria-hidden />
      <AlertDescription className="text-xs leading-4 text-muted-foreground">{children}</AlertDescription>
    </Alert>
  )
}
