/**
 * Minigráfico de cada tarjeta del índice (fase 1, 4.4): la métrica que resume el experimento,
 * sin ejes ni interacción, con sus datos precalculados. Decorativo: el dato está en la vista.
 */

import { Bar, BarChart, Cell, Line, LineChart, YAxis } from 'recharts'

import { conPiso } from '@/componentes/graficos/ejes'
import { ChartContainer } from '@/componentes/ui/chart'
import { Skeleton } from '@/componentes/ui/skeleton'
import { factores, rampaBer, series } from '@/tema/tokens'

import { CASOS_E4, CASOS_E6 } from './catalogo'
import { usePrecalculo, type Fila } from './resultados'

/** Los gráficos llenan el contenedor; el alto lo fija MiniGrafico (por defecto, el del índice). */
const ALTO = 'h-full'

function Lineas({ filas, lineas, log = false }: { filas: Record<string, number | null>[]; lineas: { clave: string; color: string; discontinua?: boolean }[]; log?: boolean }) {
  return (
    <ChartContainer config={{}} className={`${ALTO} aspect-auto w-full`}>
      <LineChart data={filas} margin={{ left: 2, right: 2, top: 4, bottom: 4 }}>
        <YAxis hide scale={log ? 'log' : 'auto'} domain={log ? [1e-12, 1] : ['auto', 'auto']} allowDataOverflow />
        {lineas.map((l) => (
          <Line key={l.clave} dataKey={l.clave} stroke={l.color} strokeWidth={1.5} strokeDasharray={l.discontinua ? '4 3' : undefined} dot={false} isAnimationActive={false} />
        ))}
      </LineChart>
    </ChartContainer>
  )
}

/** Color de la rampa para un log₁₀ BER entre −12 y log₁₀ 0.5. */
function colorRampa(logBer: number): string {
  const t = (Math.min(Math.max(logBer, -12), Math.log10(0.5)) + 12) / (Math.log10(0.5) + 12)
  return rampaBer[Math.round(t * (rampaBer.length - 1))]
}

function MapaE5({ filas }: { filas: Fila[] }) {
  const betas = [...new Set(filas.map((f) => f.beta_por_m ?? 0))].sort((a, b) => b - a) // β crece hacia arriba
  const ds = [...new Set(filas.map((f) => f.distancia_m ?? 0))].sort((a, b) => a - b)
  const celda = new Map(filas.map((f) => [`${f.beta_por_m}|${f.distancia_m}`, f.ber_media ?? 0]))
  return (
    <div className={`${ALTO} grid w-full overflow-hidden rounded-sm`} style={{ gridTemplateColumns: `repeat(${ds.length}, 1fr)` }}>
      {betas.flatMap((b) =>
        ds.map((d) => <span key={`${b}|${d}`} style={{ background: colorRampa(Math.log10(conPiso(celda.get(`${b}|${d}`)) ?? 1e-12)) }} />),
      )}
    </div>
  )
}

function contenido(clave: string, filas: Fila[]) {
  switch (clave) {
    case 'E1':
      return <Lineas filas={filas.map((f) => ({ v: f.outage ?? null }))} lineas={[{ clave: 'v', color: factores.polvo }]} />
    case 'E2': {
      const ds = [...new Set(filas.map((f) => f.distancia_m ?? 0))].sort((a, b) => a - b)
      const betas = [...new Set(filas.map((f) => f.beta_por_m ?? 0))].sort((a, b) => a - b)
      const datos = ds.map((d) =>
        Object.fromEntries(betas.map((b, i) => [`b${i}`, conPiso(filas.find((f) => f.distancia_m === d && f.beta_por_m === b)?.ber_media)])),
      )
      return <Lineas log filas={datos} lineas={betas.map((_, i) => ({ clave: `b${i}`, color: [series['chart-1'], series['chart-2'], series['chart-3']][i % 3] }))} />
    }
    case 'E3':
      return <Lineas filas={filas.map((f) => ({ v: f.outage ?? null }))} lineas={[{ clave: 'v', color: factores.bloqueo }]} />
    case 'E4': {
      const casos = Object.keys(CASOS_E4)
      const ts = [...new Set(filas.map((f) => f.t_a_c ?? 0))].sort((a, b) => a - b)
      const datos = ts.map((t) => Object.fromEntries(casos.map((c) => [c, filas.find((f) => f.caso === c && f.t_a_c === t)?.snr_db_media ?? null])))
      return <Lineas filas={datos} lineas={casos.map((c) => ({ clave: c, color: CASOS_E4[c].color }))} />
    }
    case 'E5':
      return <MapaE5 filas={filas} />
    case 'E6': {
      const datos = CASOS_E6.map((c) => ({ clave: c.clave, color: c.color, v: filas.find((f) => f.caso === c.clave)?.outage ?? 0 }))
      return (
        <ChartContainer config={{}} className={`${ALTO} aspect-auto w-full`}>
          <BarChart data={datos} margin={{ left: 2, right: 2, top: 4, bottom: 0 }}>
            <YAxis hide domain={[0, 'auto']} />
            <Bar dataKey="v" isAnimationActive={false} radius={1}>
              {datos.map((d) => (
                <Cell key={d.clave} fill={d.color} />
              ))}
            </Bar>
          </BarChart>
        </ChartContainer>
      )
    }
    case 'WIFI': {
      const limpio = filas.filter((f) => f.caso === 'limpio')
      const polvo = filas.filter((f) => f.caso === 'polvo')
      const datos = limpio.map((f, i) => ({ limpio: conPiso(f.ber_media), polvo: conPiso(polvo[i]?.ber_media), wifi: conPiso(f.wifi_ber_media) }))
      return (
        <Lineas
          log
          filas={datos}
          lineas={[
            { clave: 'limpio', color: series['chart-1'] },
            { clave: 'polvo', color: factores.polvo },
            { clave: 'wifi', color: series['chart-2'], discontinua: true },
          ]}
        />
      )
    }
    default:
      return null
  }
}

export function MiniGrafico({ clave, usaModoPolvo, alto = 'h-14' }: { clave: string; usaModoPolvo: boolean; alto?: string }) {
  const pre = usePrecalculo(clave, usaModoPolvo ? 'lognormal' : null)
  if (!pre.data) return <Skeleton className={`${alto} w-full rounded-sm`} />
  return (
    <div aria-hidden className={alto}>
      {contenido(clave, pre.data.filas)}
    </div>
  )
}
