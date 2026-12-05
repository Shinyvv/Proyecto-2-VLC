/**
 * E6, desglose por factor (nuevo en la app): outage con IC y BER (log) de la referencia, cada
 * factor por separado y los tres combinados, con el color de cada factor. Responde qué factor pesa más.
 */

import { Scale } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, ErrorBar, LabelList, ReferenceLine, Tooltip as TooltipGrafico, XAxis, YAxis } from 'recharts'

import { CajaTooltip, MarcoGrafico } from '@/componentes/graficos/comun'
import { conPiso, DOMINIO_BER, EJE, MARCAS_BER, marcaPotencia, REJILLA, rotuloReferencia } from '@/componentes/graficos/ejes'
import { Alert, AlertDescription, AlertTitle } from '@/componentes/ui/alert'
import { ChartContainer } from '@/componentes/ui/chart'
import { TarjetaComportamiento } from '@/explorar/TarjetaComportamiento'
import * as formato from '@/lib/formato'
import { neutrosGrafico } from '@/tema/tokens'

import { CASOS_E6 } from '../catalogo'
import type { Fila } from '../resultados'

import type { PropsVista } from './VistasBarrido'

const ALTO = 'h-[158px]' // con la tarjeta de bloqueo bajo la BER, todo cabe sin scroll a 1366 × 768

interface Barra {
  clave: string
  nombre: string
  corto: string
  color: string
  ber: number | null
  berTexto: string
  outage: number | null
  ic: [number, number] | null
  icTexto: string
  snr: number | null | undefined
}

function barras(filas: Fila[]): Barra[] {
  return CASOS_E6.flatMap((c) => {
    const f = filas.find((x) => x.caso === c.clave)
    if (!f) return []
    const out = f.outage ?? null
    const inf = f.outage_ic_inf
    const sup = f.outage_ic_sup
    return [{
      clave: c.clave, nombre: c.nombre, corto: c.corto, color: c.color,
      ber: conPiso(f.ber_media), berTexto: formato.ber(f.ber_media),
      outage: out,
      ic: out !== null && inf !== null && inf !== undefined && sup !== null && sup !== undefined ? [out - inf, sup - out] : null,
      icTexto: formato.intervalo(inf, sup),
      snr: f.snr_db_media,
    }]
  })
}

function tooltip(b: Barra) {
  return (
    <CajaTooltip
      titulo={b.nombre}
      filas={[
        { nombre: 'Outage', valor: `${formato.outage(b.outage)} ${b.icTexto}`, color: b.color },
        { nombre: 'BER', valor: b.berTexto },
        { nombre: 'SNR media', valor: formato.db(b.snr) },
      ]}
    />
  )
}

/** Factor aislado con más outage, comparado con los otros dos y con la combinación. */
function veredicto(datos: Barra[]): string | null {
  const solos = datos.filter((b) => b.clave.startsWith('solo_') && b.outage !== null)
  const combinado = datos.find((b) => b.clave === 'combinado')
  if (solos.length === 0) return null
  const ordenados = [...solos].sort((a, b) => (b.outage ?? 0) - (a.outage ?? 0))
  const [primero, ...resto] = ordenados
  const nombre = (b: Barra) => b.corto.replace('Solo ', '')
  const otros = resto.map((b) => `${formato.outage(b.outage)} con ${nombre(b)}`).join(' y ')
  return (
    `Por separado, el ${nombre(primero)} es el factor que más pesa: outage ${formato.outage(primero.outage)}, frente a ${otros}.` +
    (combinado ? ` Los tres a la vez llegan a ${formato.outage(combinado.outage)}.` : '')
  )
}

export function VistaE6(p: PropsVista) {
  const datos = barras(p.resultados[0]?.resultado.filas ?? [])
  const texto = veredicto(datos)
  const eje = { ...EJE, dataKey: 'corto', interval: 0 as const }

  return (
    <div className="flex flex-col gap-3">
      {texto && (
        <Alert className="border-borde-fuerte py-2">
          <Scale aria-hidden />
          <AlertTitle className="text-xs">Qué factor pesa más</AlertTitle>
          <AlertDescription className="text-xs leading-4">
            {texto} La referencia está a 4 m con FOV 90°, no es E0 (FOV 60°); los demás casos, a 6 m.
          </AlertDescription>
        </Alert>
      )}
      <div className="grid grid-cols-2 gap-4">
        <MarcoGrafico titulo="Probabilidad de interrupción por factor (IC 95 %)" nombrePng="e6_outage.png" alDescargarCsv={p.alDescargarCsv}>
          <ChartContainer config={{}} className={`${ALTO} aspect-auto w-full`}>
            <BarChart data={datos} margin={{ left: 0, right: 8, top: 18, bottom: 0 }}>
              <CartesianGrid {...REJILLA} />
              <XAxis {...eje} />
              <YAxis {...EJE} domain={[0, 'auto']} tickFormatter={(v: number) => formato.numero(v, 2)} width={38} />
              <ReferenceLine y={0.01} stroke={neutrosGrafico.umbrales} strokeDasharray="4 3" />
              <ReferenceLine y={0.1} stroke={neutrosGrafico.umbrales} strokeDasharray="4 3" label={rotuloReferencia('10 %', 'insideTopLeft')} />
              <TooltipGrafico cursor={false} content={({ active, payload }) => (active && payload?.length ? tooltip(payload[0].payload as Barra) : null)} />
              <Bar dataKey="outage" isAnimationActive={false} radius={2} maxBarSize={56}>
                {datos.map((b) => (
                  <Cell key={b.clave} fill={b.color} />
                ))}
                <ErrorBar dataKey="ic" width={6} strokeWidth={1.25} stroke="var(--foreground)" direction="y" />
                <LabelList dataKey="outage" position="top" offset={10} formatter={(v: unknown) => formato.outage(v as number)} fill={neutrosGrafico.marcas} fontSize={10} fontFamily="var(--font-mono)" />
              </Bar>
            </BarChart>
          </ChartContainer>
        </MarcoGrafico>

        <div className="flex min-w-0 flex-col gap-2">
          <MarcoGrafico titulo="BER media por factor" nombrePng="e6_ber.png" alDescargarCsv={p.alDescargarCsv}>
            <ChartContainer config={{}} className={`${ALTO} aspect-auto w-full`}>
              <BarChart data={datos} margin={{ left: 0, right: 8, top: 18, bottom: 0 }}>
                <CartesianGrid {...REJILLA} />
                <XAxis {...eje} />
                <YAxis {...EJE} scale="log" domain={DOMINIO_BER} ticks={MARCAS_BER} interval={0} tickFormatter={marcaPotencia} allowDataOverflow width={38} />
                <ReferenceLine y={1e-3} stroke={neutrosGrafico.umbrales} strokeDasharray="4 3" label={rotuloReferencia('BER 10⁻³', 'insideTopLeft')} />
                <TooltipGrafico cursor={false} content={({ active, payload }) => (active && payload?.length ? tooltip(payload[0].payload as Barra) : null)} />
                <Bar dataKey="ber" isAnimationActive={false} radius={2} maxBarSize={56}>
                  {datos.map((b) => (
                    <Cell key={b.clave} fill={b.color} />
                  ))}
                  <LabelList dataKey="berTexto" position="top" fill={neutrosGrafico.marcas} fontSize={10} fontFamily="var(--font-mono)" />
                </Bar>
              </BarChart>
            </ChartContainer>
          </MarcoGrafico>
          <TarjetaComportamiento tipo="bloqueo" />
        </div>
      </div>
    </div>
  )
}
