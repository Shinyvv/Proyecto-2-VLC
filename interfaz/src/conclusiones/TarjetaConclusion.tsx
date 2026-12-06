/**
 * Una conclusión en una fila: la recomendación del documento a la izquierda, la comparación A/B
 * con sus cifras en vivo y el dato en el centro, y "Ver en Explorar" a la derecha.
 * Componente propio (Card de shadcn): ninguna pieza de shadcn junta texto, tabla A/B y acción.
 */

import { ArrowRight, RotateCw } from 'lucide-react'

import { EtiquetaEstado } from '@/componentes/estado/EtiquetaEstado'
import { Button } from '@/componentes/ui/button'
import { Card, CardContent } from '@/componentes/ui/card'
import { Skeleton } from '@/componentes/ui/skeleton'
import type { Parametros } from '@/explorar/parametros'
import { ETIQUETA_FACTOR } from '@/lib/factores'
import * as formato from '@/lib/formato'
import { TextoMarcado } from '@/metodo/TextoMarcado'
import { factores } from '@/tema/tokens'

import type { CifrasPunto } from './cifras'
import type { Metrica, Recomendacion } from './contenido'
import { useCifrasConclusion } from './consultas'

const NOMBRE_METRICA: Record<Metrica, string> = {
  ber: 'BER',
  outage: 'outage',
  snr: 'SNR',
  margen: 'margen',
}

function ValorMetrica({ metrica, cifras }: { metrica: Metrica; cifras: CifrasPunto }) {
  // Espacios de texto (no solo margen): el lector de pantalla lee "BER 1.6·10⁻⁴", no "BER1.6·10⁻⁴"
  const nombre = (
    <>
      <span className="text-texto-tenue">{NOMBRE_METRICA[metrica]}</span>{' '}
    </>
  )
  switch (metrica) {
    case 'ber':
      return <>{nombre}{formato.ber(cifras.ber)}</>
    case 'snr':
    case 'margen': {
      const v = metrica === 'snr' ? cifras.snr : cifras.margen
      return <>{nombre}{cifras.fueraFov ? <span className="text-muted-foreground">fuera del FOV</span> : formato.db(v)}</>
    }
    case 'outage':
      return (
        <>
          {nombre}
          {formato.outage(cifras.outage)}
          {' '}
          <span className="ml-0.5 text-[11px] text-texto-tenue">IC {formato.intervalo(...cifras.outageIc)}</span>
        </>
      )
  }
}

/** A y B en dos filas: qué los distingue, estado del enlace y las dos métricas de la recomendación. */
function TablaAB({ r, a, b, rotulos }: { r: Recomendacion; a: CifrasPunto; b: CifrasPunto; rotulos: { a: string[]; b: string[] } }) {
  const filas = [
    { clave: 'A', rotulo: rotulos.a, cifras: a },
    { clave: 'B', rotulo: rotulos.b, cifras: b },
  ]
  return (
    <table className="w-full text-xs">
      <caption className="sr-only">Comparación A/B de la conclusión {r.numero}</caption>
      <tbody className="cifra">
        {filas.map((f) => (
          <tr key={f.clave}>
            <th scope="row" className="py-px pr-3 text-left font-normal whitespace-nowrap">
              <span className="mr-1 font-medium text-foreground">{f.clave}</span>{' '}
              <span className="text-muted-foreground">{f.rotulo.join(' · ')}</span>
            </th>
            <td className="py-px pr-3 whitespace-nowrap">
              <EtiquetaEstado estado={f.cifras.estado} />
            </td>
            {r.metricas.map((m) => (
              <td key={m} className="py-px pr-3 whitespace-nowrap last:pr-0">
                <ValorMetrica metrica={m} cifras={f.cifras} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

interface Props {
  r: Recomendacion
  base: Parametros | undefined
  alVerEnExplorar: (r: Recomendacion) => void
  cargandoExplorar: boolean
}

export function TarjetaConclusion({ r, base, alVerEnExplorar, cargandoExplorar }: Props) {
  const cifras = useCifrasConclusion(r, base)
  const color = factores[r.factor]

  return (
    <Card className="gap-0 border-l-2 py-2" style={{ borderLeftColor: color }}>
      <CardContent className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto] items-center gap-6 px-4">
        <div className="flex flex-col gap-0.5 self-start">
          <div className="flex items-baseline gap-2">
            <p className="etiqueta-bloque shrink-0" style={{ color }}>
              {ETIQUETA_FACTOR[r.factor]} · {r.numero}
            </p>
            <h2 className="truncate text-sm leading-5 font-semibold">{r.titulo}</h2>
            {r.experimentos && <span className="cifra shrink-0 text-[11px] text-texto-tenue">{r.experimentos}</span>}
          </div>
          <p className="text-xs leading-4 text-muted-foreground">
            <TextoMarcado texto={r.texto} />
          </p>
        </div>

        <div className="flex min-w-0 flex-col gap-1" aria-busy={cifras.cargando}>
          {cifras.descritos && (
            <p className="cifra truncate text-[11px] leading-4 text-texto-tenue">
              {cifras.descritos.comun.length > 0 ? `E0 con ${cifras.descritos.comun.join(' · ')}` : 'E0 sin cambios'}
            </p>
          )}
          {cifras.error ? (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              No se pudieron calcular las cifras: {cifras.error.message}
              <Button size="xs" variant="outline" onClick={cifras.reintentar}>
                <RotateCw aria-hidden />
                Reintentar
              </Button>
            </div>
          ) : cifras.a && cifras.b && cifras.descritos ? (
            <TablaAB r={r} a={cifras.a} b={cifras.b} rotulos={cifras.descritos} />
          ) : (
            <div className="flex flex-col gap-1.5 py-0.5">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
            </div>
          )}
          {cifras.dato ? (
            <p className="text-xs leading-4 text-foreground">
              {cifras.dato}
              {r.nota && <span className="text-muted-foreground"> {r.nota}</span>}
            </p>
          ) : (
            !cifras.error && <Skeleton className="h-3.5 w-3/4" />
          )}
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => alVerEnExplorar(r)}
          disabled={base === undefined || cargandoExplorar}
          aria-label={`Ver la conclusión ${r.numero} en Explorar como comparación A/B`}
        >
          Ver en Explorar
          <ArrowRight aria-hidden />
        </Button>
      </CardContent>
    </Card>
  )
}
