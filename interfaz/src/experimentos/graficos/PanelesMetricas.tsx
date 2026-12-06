/**
 * Paneles alineados de BER (log, piso 10⁻¹²), outage (con barras de IC 95 %) y SNR media frente a
 * una variable de barrido, con una curva por serie y una leyenda común debajo (fase 1, 8.4: sin
 * doble eje, título a la izquierda, umbrales rotulados, CSV y PNG en cada gráfico).
 * Lo usan los experimentos y las curvas E2 de Región operativa.
 */

import { memo, type ReactNode } from 'react'
import { CartesianGrid, ComposedChart, ErrorBar, Line, ReferenceLine, Tooltip as TooltipGrafico, XAxis, YAxis } from 'recharts'

import { CajaTooltip, MarcoGrafico } from '@/componentes/graficos/comun'
import { DOMINIO_BER, EJE, MARCAS_BER, marcaPotencia, REJILLA, rotuloReferencia } from '@/componentes/graficos/ejes'
import { ChartContainer } from '@/componentes/ui/chart'
import * as formato from '@/lib/formato'
import { cn } from '@/lib/utils'
import { neutrosGrafico } from '@/tema/tokens'

import { GUIONES, tablaMetrica, TITULOS, type EjeX, type FilaGrafico, type Metrica, type Serie, type Trazo } from './series'

function textoValor(m: Metrica, v: number | null | undefined): string {
  if (m === 'ber') return formato.ber(v)
  if (m === 'outage') return formato.outage(v)
  return formato.db(v)
}

interface Props {
  series: Serie[]
  eje: EjeX
  metricas: Metrica[]
  umbralSnrDb: number
  titulos?: Partial<Record<Metrica, string>>
  /** Contenido bajo un panel (tarjeta de comportamiento junto al dato). */
  debajo?: Partial<Record<Metrica, ReactNode>>
  alDescargarCsv?: () => Promise<void> | void
  nombreBase: string
  alto?: string
  /** Rótulo de la línea γth (por defecto "γth 9.80 dB"). */
  rotuloUmbralSnr?: string
}

function Panel({ m, series, eje, umbralSnrDb, titulo, alDescargarCsv, nombreBase, alto, debajo, rotuloUmbralSnr }: Omit<Props, 'metricas' | 'titulos' | 'debajo'> & { m: Metrica; titulo: string; debajo?: ReactNode }) {
  const datos = tablaMetrica(series, eje, m)
  const visibles = series.filter((s) => !s.metricas || s.metricas.includes(m))
  const xs = datos.map((d) => d.x)
  const dominio = eje.dominio ?? [Math.min(...xs), Math.max(...xs)]

  return (
    <div className="flex min-w-0 flex-col gap-2" data-presentacion={`grafico-${m}`}>
      <MarcoGrafico titulo={titulo} nombrePng={`${nombreBase}_${m}.png`} alDescargarCsv={alDescargarCsv}>
        <ChartContainer config={{}} className={cn(alto, 'aspect-auto w-full')}>
          <ComposedChart data={datos} margin={{ left: 0, right: 10, top: 8, bottom: 14 }}>
            <CartesianGrid {...REJILLA} />
            <XAxis
              {...EJE}
              type="number"
              dataKey="x"
              domain={dominio}
              ticks={eje.marcas}
              tickFormatter={eje.marca}
              label={{ value: eje.titulo, position: 'insideBottom', offset: -10, fill: neutrosGrafico.marcas, fontSize: 10 }}
            />
            {m === 'ber' && (
              <YAxis {...EJE} scale="log" domain={DOMINIO_BER} ticks={MARCAS_BER} interval={0} tickFormatter={marcaPotencia} allowDataOverflow width={38} />
            )}
            {m === 'outage' && (
              <YAxis {...EJE} domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} interval={0} tickFormatter={(v: number) => formato.numero(v, 2)} width={38} />
            )}
            {m === 'snr' && <YAxis {...EJE} domain={['auto', 'auto']} tickFormatter={(v: number) => formato.numero(v, 0)} width={38} />}

            {m === 'ber' && <ReferenceLine y={1e-3} stroke={neutrosGrafico.umbrales} strokeDasharray="4 3" label={rotuloReferencia('BER 10⁻³', 'insideBottomRight')} />}
            {m === 'outage' && <ReferenceLine y={0.01} stroke={neutrosGrafico.umbrales} strokeDasharray="4 3" />}
            {m === 'outage' && <ReferenceLine y={0.1} stroke={neutrosGrafico.umbrales} strokeDasharray="4 3" label={rotuloReferencia('10 %', 'insideTopRight')} />}
            {m === 'snr' && (
              <ReferenceLine y={umbralSnrDb} stroke={neutrosGrafico.umbrales} strokeDasharray="4 3" label={rotuloReferencia(rotuloUmbralSnr ?? `γth ${formato.numero(umbralSnrDb, 2)} dB`, 'insideBottomLeft')} />
            )}

            <TooltipGrafico
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null
                const fila = payload[0].payload as FilaGrafico
                const filas = visibles
                  .filter((s) => !s.referencia)
                  .map((s) => {
                    const v = fila[s.id] as number | null | undefined
                    const intervalo = fila[`${s.id}_ic`] as [number, number] | undefined
                    const texto = textoValor(m, v)
                    return {
                      nombre: s.nombre,
                      color: s.color,
                      valor: m === 'outage' && intervalo && v !== null && v !== undefined ? `${texto} ${formato.intervalo(v - intervalo[0], v + intervalo[1])}` : texto,
                    }
                  })
                return <CajaTooltip titulo={eje.tooltip(Number(label ?? fila.x))} filas={filas} />
              }}
            />

            {visibles.map((s) => (
              <Line
                key={s.id}
                dataKey={s.id}
                name={s.nombre}
                stroke={s.color}
                strokeWidth={s.referencia ? 1.25 : 2}
                strokeDasharray={GUIONES[s.trazo ?? (s.referencia ? 'discontinuo' : 'continuo')]}
                dot={s.referencia ? false : { r: 2, strokeWidth: 0, fill: s.color }}
                activeDot={s.referencia ? false : { r: 3 }}
                isAnimationActive={false}
                connectNulls={false}
              >
                {m === 'outage' && !s.referencia && <ErrorBar dataKey={`${s.id}_ic`} width={3} strokeWidth={1} stroke={s.color} direction="y" />}
              </Line>
            ))}
          </ComposedChart>
        </ChartContainer>
      </MarcoGrafico>
      {debajo}
    </div>
  )
}

/** Muestra de trazo para la leyenda (color y estilo de línea: el estado nunca va solo por color). */
export function MuestraTrazo({ color, trazo = 'continuo' }: { color: string; trazo?: Trazo }) {
  return (
    <svg width="20" height="8" aria-hidden className="shrink-0">
      <line x1="1" y1="4" x2="19" y2="4" stroke={color} strokeWidth="2" strokeDasharray={GUIONES[trazo]} />
    </svg>
  )
}

export function LeyendaSeries({ series }: { series: Serie[] }) {
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] leading-4 text-muted-foreground" aria-label="Leyenda">
      {series.map((s) => (
        <li key={s.id} className="flex items-center gap-1.5">
          <MuestraTrazo color={s.color} trazo={s.trazo ?? (s.referencia ? 'discontinuo' : 'continuo')} />
          {s.nombre}
        </li>
      ))}
    </ul>
  )
}

export const PanelesMetricas = memo(function PanelesMetricas({ metricas, titulos, debajo, series, ...resto }: Props) {
  return (
    <div className="flex flex-col gap-2">
      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${metricas.length}, minmax(0, 1fr))` }}>
        {metricas.map((m) => (
          <Panel key={m} m={m} series={series} titulo={titulos?.[m] ?? TITULOS[m]} debajo={debajo?.[m]} {...resto} />
        ))}
      </div>
      <LeyendaSeries series={series} />
    </div>
  )
})
