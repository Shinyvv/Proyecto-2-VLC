import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'

import { useExperimentos } from '@/api/consultas'
import { Button } from '@/componentes/ui/button'
import { Skeleton } from '@/componentes/ui/skeleton'
import { ETIQUETA_FACTOR } from '@/lib/factores'

import { PendienteDeFase } from './PendienteDeFase'

export default function Experimento() {
  const { clave = '' } = useParams()
  const experimentos = useExperimentos()
  const experimento = experimentos.data?.find((e) => e.clave.toLowerCase() === clave.toLowerCase())

  const volver = (
    <Button asChild variant="ghost" size="sm" className="self-start">
      <Link to="/experimentos">
        <ArrowLeft aria-hidden />
        Todos los experimentos
      </Link>
    </Button>
  )

  if (experimentos.isPending) {
    return (
      <section className="mx-auto flex max-w-5xl flex-col gap-3 px-6 py-8" aria-busy>
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-7 w-96" />
        <Skeleton className="h-5 w-[32rem]" />
      </section>
    )
  }

  if (!experimento) {
    return (
      <PendienteDeFase
        etiqueta="Experimentos"
        titulo={`No existe el experimento «${clave}»`}
        descripcion="Elige uno de la lista de experimentos."
        fase={5}
      >
        {volver}
      </PendienteDeFase>
    )
  }

  return (
    <PendienteDeFase
      etiqueta={`${ETIQUETA_FACTOR[experimento.factor] ?? experimento.factor} · ${experimento.clave === 'WIFI' ? 'Wi-Fi' : experimento.clave}`}
      titulo={experimento.titulo}
      descripcion={experimento.frase}
      fase={5}
    >
      {volver}
    </PendienteDeFase>
  )
}
