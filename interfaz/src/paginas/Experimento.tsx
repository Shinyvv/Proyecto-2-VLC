import { useParams } from 'react-router'

import { useExperimentos } from '@/api/consultas'
import { Skeleton } from '@/componentes/ui/skeleton'
import { Volver, VistaExperimento } from '@/experimentos/VistaExperimento'

/** /experimentos/:clave (la clave admite mayúsculas y minúsculas, p. ej. /experimentos/wifi). */
export default function Experimento() {
  const { clave = '' } = useParams()
  const experimentos = useExperimentos()
  const info = experimentos.data?.find((e) => e.clave.toLowerCase() === clave.toLowerCase())

  if (experimentos.isPending) {
    return (
      <section className="mx-auto flex max-w-[1340px] flex-col gap-3 px-6 pt-4" aria-busy="true" aria-label="Cargando el experimento">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-7 w-96" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-[320px] w-full" />
      </section>
    )
  }

  if (!info) {
    return (
      <section className="mx-auto flex max-w-[1340px] flex-col items-start gap-2 px-6 pt-4">
        <Volver />
        <h1 className="text-xl leading-7 font-semibold">No existe el experimento «{clave}»</h1>
        <p className="text-muted-foreground">
          {experimentos.isError ? 'No se pudo cargar la lista de experimentos.' : 'Elige uno de la lista de experimentos.'}
        </p>
      </section>
    )
  }

  // La clave reinicia el estado local (recálculo en curso) al cambiar de experimento
  return <VistaExperimento key={info.clave} info={info} />
}
