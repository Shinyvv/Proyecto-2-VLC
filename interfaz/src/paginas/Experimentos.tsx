import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'

import { useExperimentos } from '@/api/consultas'
import { Card, CardContent } from '@/componentes/ui/card'
import { Skeleton } from '@/componentes/ui/skeleton'
import { rotuloClave } from '@/experimentos/catalogo'
import { MiniGrafico } from '@/experimentos/MiniGrafico'
import { colorFactor, ETIQUETA_FACTOR } from '@/lib/factores'

/**
 * Índice de Experimentos (fase 1, 4.4): E1 a E6 y Wi-Fi 5 GHz, cada uno con el color de su factor,
 * una frase, un minigráfico y el estado de su precálculo.
 */
export default function Experimentos() {
  const experimentos = useExperimentos()

  return (
    <section className="mx-auto flex max-w-[1340px] flex-col gap-3 px-6 py-5">
      <header className="flex flex-col gap-1">
        <p className="etiqueta-bloque">Experimentos</p>
        <h1 className="text-xl leading-7 font-semibold">Siete experimentos precalculados</h1>
        <p className="max-w-3xl text-muted-foreground">
          Cada uno usa su propia configuración, abre con su resultado precalculado y se puede recalcular con otras
          realizaciones. Los ajustes de Explorar no se aplican aquí.
        </p>
      </header>

      <ul className="grid grid-cols-4 gap-3" aria-busy={experimentos.isPending}>
        {experimentos.isPending &&
          Array.from({ length: 7 }, (_, i) => (
            <li key={i}>
              <Skeleton className="h-[204px] rounded-lg" />
            </li>
          ))}
        {experimentos.data?.map((e) => {
          const pre = e.precalculos.find((p) => p.modo_polvo === null || p.modo_polvo === 'lognormal') ?? e.precalculos[0]
          return (
            <li key={e.clave}>
              <Link
                to={`/experimentos/${e.clave.toLowerCase()}`}
                className="group block h-full rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <Card className="h-full gap-2 border-t-2 py-3 transition-colors group-hover:bg-accent" style={{ borderTopColor: colorFactor(e.factor) }}>
                  <CardContent className="flex h-full flex-col gap-1.5 px-3">
                    <p className="etiqueta-bloque">
                      {ETIQUETA_FACTOR[e.factor] ?? e.factor} · {rotuloClave(e.clave)}
                    </p>
                    <p className="font-semibold">{e.titulo}</p>
                    <p className="text-xs leading-4 text-muted-foreground">{e.frase}</p>
                    <div className="mt-auto pt-1">
                      <MiniGrafico clave={e.clave} usaModoPolvo={e.usa_modo_polvo} />
                    </div>
                    <p className="flex items-center text-[11px] leading-4 text-texto-tenue tabular-nums">
                      {pre ? `precalculado · ${pre.realizaciones} realizaciones · semilla ${pre.semilla}` : 'sin precálculo'}
                      <ArrowRight className="ml-auto size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </p>
                  </CardContent>
                </Card>
              </Link>
            </li>
          )
        })}
      </ul>
      {experimentos.isError && <p className="text-muted-foreground">No se pudo cargar la lista de experimentos.</p>}
    </section>
  )
}
