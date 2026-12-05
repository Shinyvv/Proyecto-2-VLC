/**
 * Debajo de los mapas (con scroll de página, fase 1, 4.3): las curvas de E2 frente a la distancia
 * para β = 0, 0.1 y 0.2 m⁻¹ en el modo de polvo del mapa. Son cortes horizontales del mapa E5 con
 * más detalle; si E2 se recalculó en su vista, se usa ese resultado.
 */

import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'

import type { Esquemas } from '@/api/cliente'
import { Button } from '@/componentes/ui/button'
import { Skeleton } from '@/componentes/ui/skeleton'
import { TEXTO_MODO } from '@/experimentos/catalogo'
import {
  claveResultado, elegirResultado, SEMILLA_EXPERIMENTOS, usePrecalculo, useResultados, type ModoBarrido,
} from '@/experimentos/resultados'
import { VistaE2 } from '@/experimentos/vistas/VistasBarrido'
import { descargarArchivo } from '@/lib/descargas'

export function CurvasE2({ modo, info }: { modo: ModoBarrido; info: Esquemas['ExperimentoInfo'] }) {
  const n = useResultados((s) => s.selecciones.E2?.realizaciones) ?? info.realizaciones_defecto
  const recalculado = useResultados((s) => s.recalculados[claveResultado('experimento', 'E2', modo, n, SEMILLA_EXPERIMENTOS)])
  const pre = usePrecalculo('E2', modo)
  const elegido = elegirResultado(pre.data, recalculado, pre.data?.realizaciones === n)

  const descargarCsv = async () => {
    const r = elegido?.resultado
    if (r?.archivo_csv) await descargarArchivo(r.archivo_csv, `e2_${modo}_${r.realizaciones}.csv`)
  }

  return (
    <section className="flex flex-col gap-2 border-t border-border pt-4" aria-labelledby="titulo-curvas-e2">
      <div className="flex items-baseline gap-3">
        <h2 id="titulo-curvas-e2" className="font-semibold">
          E2 · Curvas frente a la distancia
        </h2>
        <p className="cifra text-xs text-muted-foreground">
          β = 0, 0.1 y 0.2 m⁻¹ · polvo {TEXTO_MODO[modo].toLowerCase()}
          {elegido && ` · ${elegido.origen} · ${elegido.resultado.realizaciones ?? '?'} realizaciones · semilla ${elegido.resultado.semilla}`}
        </p>
        <Button asChild variant="ghost" size="sm" className="ml-auto h-7">
          <Link to="/experimentos/e2">
            Abrir E2
            <ArrowRight aria-hidden />
          </Link>
        </Button>
      </div>
      {elegido ? (
        <VistaE2 resultados={[{ modo, resultado: elegido.resultado }]} umbralSnrDb={info.snr_umbral_db} alDescargarCsv={descargarCsv} />
      ) : pre.error ? (
        <p className="text-muted-foreground" role="alert">
          No se pudieron cargar las curvas de E2: {pre.error.message}
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-4" aria-busy="true" aria-label="Cargando las curvas de E2">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-[290px] rounded-lg" />
          ))}
        </div>
      )}
    </section>
  )
}
