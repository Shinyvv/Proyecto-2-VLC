/**
 * Curvas frente a la distancia: BER (log, piso 10⁻¹²), outage con IC 95 % y SNR media, con eje x
 * compartido. Rótulos: umbrales, límite del FOV, distancia máxima segura y posición del receptor.
 * Con Comparar A/B, la curva de A se dibuja tenue y discontinua.
 */

import { memo } from 'react'
import { Area, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, Tooltip as TooltipGrafico, XAxis, YAxis } from 'recharts'

import type { Esquemas } from '@/api/cliente'
import { CajaTooltip, MarcoGrafico } from '@/componentes/graficos/comun'
import { conPiso, DOMINIO_BER, EJE, MARCAS_BER, marcaPotencia, REJILLA, rotuloReferencia } from '@/componentes/graficos/ejes'
import { ChartContainer } from '@/componentes/ui/chart'
import { descargarDesdeApi } from '@/lib/descargas'
import * as formato from '@/lib/formato'
import { cn } from '@/lib/utils'
import { neutrosGrafico, series } from '@/tema/tokens'

import { D_MAX_M, DZ_M, sinDistancia, type Parametros } from '../parametros'

type Curva = Esquemas['RespuestaCurva']

interface Props {
  curva: Curva
  curvaA?: Curva
  parametros: Parametros
  distancia: number
  umbralSnrDb: number
  altura?: string
}

type Fila = {
  d: number
  ber: number | null
  outage: number | null
  ic: [number, number] | null
  snr: number | null
  berA?: number | null
  outageA?: number | null
  snrA?: number | null
}

function combinar(curva: Curva, curvaA?: Curva): Fila[] {
  const porDistancia = new Map(curvaA?.filas.map((f) => [f.distancia_m, f]))
  return curva.filas.map((f) => {
    const a = porDistancia.get(f.distancia_m)
    return {
      d: f.distancia_m ?? 0,
      ber: conPiso(f.ber_media),
      outage: f.outage ?? null,
      ic: f.outage_ic_inf !== null && f.outage_ic_inf !== undefined && f.outage_ic_sup !== null && f.outage_ic_sup !== undefined ? [f.outage_ic_inf, f.outage_ic_sup] : null,
      snr: f.snr_db_media ?? null,
      ...(curvaA && { berA: conPiso(a?.ber_media), outageA: a?.outage ?? null, snrA: a?.snr_db_media ?? null }),
    }
  })
}

const EJE_X = {
  ...EJE,
  type: 'number' as const,
  dataKey: 'd',
  domain: [DZ_M, D_MAX_M] as [number, number],
  ticks: [4, 5, 6, 7, 8, 9, 10],
  tickFormatter: (v: number) => `${v}`,
}

function LineasVerticales({ curva, distancia }: { curva: Curva; distancia: number }) {
  const segura = curva.distancia_maxima_segura
  return (
    <>
      {curva.corte_fov_m !== null && curva.corte_fov_m <= D_MAX_M && (
        <ReferenceLine x={curva.corte_fov_m} stroke={series['chart-8']} strokeDasharray="4 3" label={rotuloReferencia('Límite FOV', 'insideTopLeft')} />
      )}
      {segura.estado === 'cruce' && segura.distancia_m !== null && (
        <ReferenceLine x={segura.distancia_m} stroke={series['chart-3']} strokeDasharray="2 3" />
      )}
      <ReferenceLine x={distancia} stroke="var(--foreground)" strokeOpacity={0.6} />
    </>
  )
}

function tooltip(titulo: (d: number) => string, filas: (f: Fila) => { nombre: string; valor: string; color?: string }[]) {
  return ({ active, payload }: { active?: boolean; payload?: readonly { payload?: unknown }[] }) => {
    if (!active || !payload?.length) return null
    const f = payload[0].payload as Fila
    return <CajaTooltip titulo={titulo(f.d)} filas={filas(f)} />
  }
}

const tituloD = (d: number) => `d = ${formato.distancia(d)}`

export const CurvasDistancia = memo(function CurvasDistancia({ curva, curvaA, parametros, distancia, umbralSnrDb, altura = 'h-[128px]' }: Props) {
  const datos = combinar(curva, curvaA)
  const conA = curvaA !== undefined
  const csv = () =>
    descargarDesdeApi('/api/curva?formato=csv', sinDistancia(parametros, DZ_M), `curva_${parametros.escenario.toLowerCase()}.csv`)
  const leyenda = conA ? <Legend verticalAlign="bottom" height={16} iconSize={8} wrapperStyle={{ fontSize: 10 }} /> : null
  const segura = curva.distancia_maxima_segura

  return (
    <div className="flex flex-col gap-2">
      <MarcoGrafico titulo="BER media" nombrePng="curva_ber.png" alDescargarCsv={csv}>
        <ChartContainer config={{}} className={cn(altura, 'aspect-auto w-full')}>
          <ComposedChart data={datos} margin={{ left: 0, right: 8, top: 6, bottom: 0 }}>
            <CartesianGrid {...REJILLA} />
            <XAxis {...EJE_X} />
            <YAxis {...EJE} scale="log" domain={DOMINIO_BER} ticks={MARCAS_BER} interval={0} tickFormatter={marcaPotencia} allowDataOverflow width={36} />
            <ReferenceLine y={1e-3} stroke={neutrosGrafico.umbrales} strokeDasharray="4 3" label={rotuloReferencia('BER 10⁻³', 'insideBottomLeft')} />
            <LineasVerticales curva={curva} distancia={distancia} />
            <TooltipGrafico content={tooltip(tituloD, (f) => [
              { nombre: conA ? 'BER B' : 'BER', valor: formato.ber(f.ber), color: series['chart-1'] },
              ...(conA ? [{ nombre: 'BER A', valor: formato.ber(f.berA), color: neutrosGrafico.marcas }] : []),
            ])} />
            {conA && <Line dataKey="berA" name="A" stroke={neutrosGrafico.marcas} strokeDasharray="4 3" dot={false} isAnimationActive={false} connectNulls={false} />}
            <Line dataKey="ber" name={conA ? 'B (actual)' : 'BER'} stroke={series['chart-1']} strokeWidth={2} dot={false} isAnimationActive={false} />
            {leyenda}
          </ComposedChart>
        </ChartContainer>
      </MarcoGrafico>

      <MarcoGrafico titulo="Probabilidad de interrupción (IC 95 %)" nombrePng="curva_outage.png" alDescargarCsv={csv}>
        <ChartContainer config={{}} className={cn(altura, 'aspect-auto w-full')}>
          <ComposedChart data={datos} margin={{ left: 0, right: 8, top: 6, bottom: 0 }}>
            <CartesianGrid {...REJILLA} />
            <XAxis {...EJE_X} />
            <YAxis {...EJE} domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} interval={0} tickFormatter={(v: number) => formato.numero(v, 2)} width={36} />
            <ReferenceLine y={0.01} stroke={neutrosGrafico.umbrales} strokeDasharray="4 3" />
            <ReferenceLine y={0.1} stroke={neutrosGrafico.umbrales} strokeDasharray="4 3" label={rotuloReferencia('10 %', 'insideTopRight')} />
            <LineasVerticales curva={curva} distancia={distancia} />
            <TooltipGrafico content={tooltip(tituloD, (f) => [
              { nombre: conA ? 'Outage B' : 'Outage', valor: formato.outage(f.outage), color: series['chart-2'] },
              { nombre: 'IC 95 %', valor: f.ic ? formato.intervalo(f.ic[0], f.ic[1]) : formato.SIN_DATO },
              ...(conA ? [{ nombre: 'Outage A', valor: formato.outage(f.outageA), color: neutrosGrafico.marcas }] : []),
            ])} />
            <Area dataKey="ic" name="IC 95 %" stroke="none" fill={series['chart-2']} fillOpacity={0.18} isAnimationActive={false} legendType="none" />
            {conA && <Line dataKey="outageA" name="A" stroke={neutrosGrafico.marcas} strokeDasharray="4 3" dot={false} isAnimationActive={false} />}
            <Line dataKey="outage" name={conA ? 'B (actual)' : 'Outage'} stroke={series['chart-2']} strokeWidth={2} dot={false} isAnimationActive={false} />
            {leyenda}
          </ComposedChart>
        </ChartContainer>
      </MarcoGrafico>

      <MarcoGrafico titulo="SNR media (dB)" nombrePng="curva_snr.png" alDescargarCsv={csv}>
        <ChartContainer config={{}} className={cn(altura, 'aspect-auto w-full')}>
          <ComposedChart data={datos} margin={{ left: 0, right: 8, top: 6, bottom: 0 }}>
            <CartesianGrid {...REJILLA} />
            <XAxis {...EJE_X} />
            <YAxis {...EJE} width={36} domain={['auto', 'auto']} tickFormatter={(v: number) => formato.numero(v, 0)} />
            <ReferenceLine y={umbralSnrDb} stroke={neutrosGrafico.umbrales} strokeDasharray="4 3" label={rotuloReferencia(`γth ${formato.numero(umbralSnrDb, 2)} dB`, 'insideBottomRight')} />
            <LineasVerticales curva={curva} distancia={distancia} />
            <TooltipGrafico content={tooltip(tituloD, (f) => [
              { nombre: conA ? 'SNR B' : 'SNR', valor: formato.db(f.snr), color: series['chart-3'] },
              ...(conA ? [{ nombre: 'SNR A', valor: formato.db(f.snrA), color: neutrosGrafico.marcas }] : []),
            ])} />
            {conA && <Line dataKey="snrA" name="A" stroke={neutrosGrafico.marcas} strokeDasharray="4 3" dot={false} isAnimationActive={false} />}
            <Line dataKey="snr" name={conA ? 'B (actual)' : 'SNR'} stroke={series['chart-3']} strokeWidth={2} dot={false} isAnimationActive={false} />
            {leyenda}
          </ComposedChart>
        </ChartContainer>
      </MarcoGrafico>

      <p className="cifra text-[11px] leading-4 text-muted-foreground">
        {segura.estado === 'cruce' && segura.distancia_m !== null && `Distancia máxima segura (BER ≤ 10⁻³): ${formato.distancia(segura.distancia_m, 1)}`}
        {segura.estado === 'corte_fov' && segura.distancia_m !== null && `Distancia máxima segura: ${formato.distancia(segura.distancia_m, 1)}, limitada por el FOV`}
        {segura.estado === 'todo_seguro' && 'BER ≤ 10⁻³ en todo el recorrido'}
        {segura.estado === 'nada_seguro' && 'BER > 10⁻³ ya desde la distancia mínima'}
        {` · ${curva.realizaciones_usadas} realizaciones por punto`}
      </p>
    </div>
  )
})
