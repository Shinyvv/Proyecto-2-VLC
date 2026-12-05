import { Link } from 'react-router'

import { useExperimentos } from '@/api/consultas'
import { Card, CardContent } from '@/componentes/ui/card'
import { Skeleton } from '@/componentes/ui/skeleton'
import { colorFactor, ETIQUETA_FACTOR } from '@/lib/factores'

import { PendienteDeFase } from './PendienteDeFase'

/** Provisional: índice leído de la API (prueba el cliente tipado). Las vistas completas llegan en la fase 5. */
export default function Experimentos() {
  const experimentos = useExperimentos()

  return (
    <PendienteDeFase
      etiqueta="Experimentos"
      titulo="Siete experimentos precalculados"
      descripcion="Cada experimento abre con su resultado precalculado y se puede recalcular con progreso y cancelación."
      fase={5}
    >
      <ul className="mt-2 grid grid-cols-4 gap-3" aria-busy={experimentos.isPending}>
        {experimentos.isPending &&
          Array.from({ length: 7 }, (_, i) => (
            <li key={i}>
              <Skeleton className="h-28 rounded-lg" />
            </li>
          ))}
        {experimentos.data?.map((e) => (
          <li key={e.clave}>
            <Link to={`/experimentos/${e.clave.toLowerCase()}`} className="block h-full rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
              <Card className="h-full gap-1.5 border-t-2 py-3 transition-colors hover:bg-accent" style={{ borderTopColor: colorFactor(e.factor) }}>
                <CardContent className="flex flex-col gap-1.5 px-3">
                  <p className="etiqueta-bloque">
                    {ETIQUETA_FACTOR[e.factor] ?? e.factor} · {e.clave === 'WIFI' ? 'Wi-Fi' : e.clave}
                  </p>
                  <p className="font-semibold">{e.titulo}</p>
                  <p className="text-xs leading-4 text-muted-foreground">{e.frase}</p>
                </CardContent>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
      {experimentos.isError && (
        <p className="text-muted-foreground">No se pudo cargar la lista de experimentos.</p>
      )}
    </PendienteDeFase>
  )
}
