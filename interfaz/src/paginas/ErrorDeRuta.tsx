import { OctagonX } from 'lucide-react'
import { isRouteErrorResponse, Link, useRouteError } from 'react-router'

import { Alert, AlertDescription, AlertTitle } from '@/componentes/ui/alert'
import { Button } from '@/componentes/ui/button'

/** Error inesperado al cargar o pintar una sección: se explica y se ofrece salir, sin pantalla en blanco. */
export function ErrorDeRuta() {
  const error = useRouteError()
  const detalle = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : String(error)

  return (
    <section className="mx-auto flex max-w-3xl flex-col gap-3 px-6 py-8">
      <Alert variant="destructive">
        <OctagonX aria-hidden />
        <AlertTitle>Esta sección ha fallado</AlertTitle>
        <AlertDescription className="cifra break-all">{detalle}</AlertDescription>
      </Alert>
      <div className="flex gap-2">
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Recargar
        </Button>
        <Button asChild variant="ghost">
          <Link to="/" reloadDocument>
            Ir a Inicio
          </Link>
        </Button>
      </div>
    </section>
  )
}
