/**
 * Inicio (fase 1, 4.1): titular aprobado (F5, variante 2) con la escena 3D fija de la nave,
 * cuatro tarjetas de entrada con miniatura y la banda de los cuatro factores con su ecuación.
 * Es la única sección con scroll de página. La escena se descarga aparte: el texto sale antes.
 */

import { ArrowRight, Rotate3d } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { Link } from 'react-router'

import { Button } from '@/componentes/ui/button'
import { Card, CardContent } from '@/componentes/ui/card'
import { Skeleton } from '@/componentes/ui/skeleton'
import { ENTRADAS, FACTORES } from '@/inicio/contenido'
import { MiniaturaEntrada } from '@/inicio/Miniaturas'
import { factores } from '@/tema/tokens'

const EscenaPortada = lazy(() => import('@/inicio/EscenaPortada'))

function Portada() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_640px] items-center gap-10">
      <div className="flex flex-col gap-5">
        <p className="etiqueta-bloque">Simulador · Luz visible · OOK-NRZ 1 Mb/s</p>
        <h1 className="text-[44px] leading-[48px] font-semibold tracking-[-0.02em]">
          ¿Cuánto aguanta un enlace de luz en una nave industrial?
        </h1>
        <p className="max-w-xl text-base text-muted-foreground">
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
      </div>

      <figure className="relative h-[340px] overflow-hidden rounded-xl border border-border bg-lienzo">
        <div
          className="absolute inset-0"
          role="img"
          aria-label="Escena 3D de la nave: el LED en el techo, su cono de luz y el receptor a 6.5 m, dentro de su campo de visión."
        >
          <Suspense fallback={<Skeleton className="size-full rounded-none" />}>
            <EscenaPortada />
          </Suspense>
        </div>
        <p className="pointer-events-none absolute top-2.5 left-3 flex items-center gap-1.5 text-[11px] text-texto-tenue">
          <Rotate3d className="size-3.5" aria-hidden />
          Arrastra para girar
        </p>
        <figcaption className="cifra pointer-events-none absolute bottom-2.5 left-3 text-[11px] text-texto-tenue">
          LED a 5 m del suelo · receptor a 1 m, a d = 6.5 m · FOV 60° · aire limpio
        </figcaption>
      </figure>
    </div>
  )
}

function TarjetasEntrada() {
  return (
    <section className="flex flex-col gap-2.5" aria-labelledby="titulo-entradas">
      <h2 id="titulo-entradas" className="etiqueta-bloque">
        Empezar por
      </h2>
      <ul className="grid grid-cols-4 gap-4">
        {ENTRADAS.map((e) => (
          <li key={e.ruta}>
            <Link
              to={e.ruta}
              className="group block h-full rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <Card className="h-full gap-0 py-3 transition-colors group-hover:bg-accent">
                <CardContent className="flex h-full flex-col gap-1.5 px-3">
                  <MiniaturaEntrada tipo={e.miniatura} />
                  <p className="etiqueta-bloque mt-1.5">{e.etiqueta}</p>
                  <p className="font-semibold">{e.titulo}</p>
                  <p className="text-xs leading-4 text-muted-foreground">{e.descripcion}</p>
                  <p className="mt-auto flex items-center gap-1 pt-1 text-xs font-medium text-foreground">
                    Abrir
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </p>
                </CardContent>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function CuatroFactores() {
  return (
    <section className="flex flex-col gap-2.5" aria-labelledby="titulo-factores">
      <h2 id="titulo-factores" className="etiqueta-bloque">
        Los cuatro factores
      </h2>
      <ul className="grid grid-cols-4 overflow-hidden rounded-xl border border-border bg-card">
        {FACTORES.map((f) => (
          <li key={f.factor} className="flex flex-col gap-2 border-l border-border px-4 py-3 first:border-l-0">
            <p className="etiqueta-bloque flex items-center gap-2" style={{ color: factores[f.factor] }}>
              <span className="h-3 w-0.5 rounded-full" style={{ background: factores[f.factor] }} aria-hidden />
              {f.etiqueta}
            </p>
            <p className="cifra text-base text-foreground">{f.ecuacion}</p>
            <p className="text-sm text-muted-foreground">{f.frase}</p>
            <Link
              to={`/experimentos/${f.experimento.toLowerCase()}`}
              className="mt-auto inline-flex w-fit items-center gap-1 rounded-sm text-xs font-medium text-foreground underline-offset-3 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              Ver {f.experimento}
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function Inicio() {
  return (
    <section className="mx-auto flex max-w-[1340px] flex-col gap-8 px-6 pt-8 pb-10">
      <Portada />
      <TarjetasEntrada />
      <CuatroFactores />
    </section>
  )
}
