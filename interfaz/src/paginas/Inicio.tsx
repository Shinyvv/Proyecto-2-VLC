import { ArrowRight, Construction } from 'lucide-react'
import { Link } from 'react-router'

import { Button } from '@/componentes/ui/button'

/** Provisional: el titular aprobado (F5, variante 2) y accesos. La portada completa llega en la fase 6. */
export default function Inicio() {
  return (
    <section className="mx-auto flex max-w-5xl flex-col gap-5 px-6 py-14">
      <p className="etiqueta-bloque">Simulador · Luz visible · OOK-NRZ 1 Mb/s</p>
      <h1 className="max-w-3xl text-[44px] leading-[48px] font-semibold tracking-[-0.02em]">
        ¿Cuánto aguanta un enlace de luz en una nave industrial?
      </h1>
      <p className="max-w-2xl text-base text-muted-foreground">
        Mueve el receptor, añade polvo, bloqueos y calor, y mira en directo la tasa de error y la probabilidad de
        interrupción.
      </p>
      <div className="flex gap-2">
        <Button asChild>
          <Link to="/explorar">
            Explorar el enlace
            <ArrowRight aria-hidden />
          </Link>
        </Button>
        <Button asChild variant="secondary">
          <Link to="/region">Ver la región operativa</Link>
        </Button>
      </div>
      <p className="mt-6 flex items-center gap-2 text-muted-foreground">
        <Construction className="size-4 shrink-0" aria-hidden />
        La portada completa (escena 3D, accesos y los cuatro factores) se construye en la fase 6.
      </p>
    </section>
  )
}
