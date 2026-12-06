/**
 * Miniaturas de las tarjetas de entrada de Inicio, dibujadas con datos y sin interacción: esquema
 * lateral de la escena (SVG), mapa E5 y curva de validación con los precalculados, y los
 * experimentos con el color de su factor. Decorativas: el contenido está en cada sección.
 * Sin Plotly ni una segunda escena 3D en Inicio (fase 1, 4.1).
 */

import { ComposedChart, Line, Scatter, XAxis, YAxis } from 'recharts'

import { useExperimentos } from '@/api/consultas'
import { ChartContainer } from '@/componentes/ui/chart'
import { Skeleton } from '@/componentes/ui/skeleton'
import { NOMBRE_CORTO, rotuloClave } from '@/experimentos/catalogo'
import { MiniGrafico } from '@/experimentos/MiniGrafico'
import { useValidacionMc } from '@/experimentos/resultados'
import { colorFactor } from '@/lib/factores'
import { BITS_PRECALCULO, decadas, puntosValidacion } from '@/metodo/validacion'
import { base, escena, factores, series } from '@/tema/tokens'

import type { Miniatura } from './contenido'

const ALTO = 'h-[92px]'

// --- Escena: esquema lateral (receptor a d = 6.5 m, FOV 60°, como la escena de la portada) -------

const ANCHO_SVG = 240
const ALTO_SVG = 92
const X0 = 34 // posición del LED
const PX_M = 18 // píxeles por metro en horizontal
const Y_TECHO = 10
const Y_SUELO = 84
const PX_M_VERTICAL = (Y_SUELO - Y_TECHO) / 5
const Y_RX = Y_SUELO - PX_M_VERTICAL
const X_RX = X0 + Math.sqrt(6.5 ** 2 - 4 ** 2) * PX_M
const MEDIO_CONO = 4 * Math.tan(Math.PI / 3) * PX_M // cono de media potencia (60°) a la altura del receptor
const MEDIO_FOV = 4 * Math.tan(Math.PI / 3) * PX_M // FOV de 60° en el techo

function EsquemaEscena() {
  return (
    <svg viewBox={`0 0 ${ANCHO_SVG} ${ALTO_SVG}`} className="size-full" preserveAspectRatio="xMidYMid meet">
      <rect width={ANCHO_SVG} height={ALTO_SVG} fill={base.lienzo} />
      <line x1={6} x2={ANCHO_SVG - 6} y1={Y_TECHO} y2={Y_TECHO} stroke="#ffffff" strokeOpacity={0.14} />
      <line x1={6} x2={ANCHO_SVG - 6} y1={Y_SUELO} y2={Y_SUELO} stroke="#ffffff" strokeOpacity={0.14} />
      <polygon points={`${X0},${Y_TECHO} ${X0 - MEDIO_CONO},${Y_RX} ${X0 + MEDIO_CONO},${Y_RX}`} fill={escena.conoLed} fillOpacity={escena.opacidadCono} />
      <polygon points={`${X_RX},${Y_RX} ${X_RX - MEDIO_FOV},${Y_TECHO} ${X_RX + MEDIO_FOV},${Y_TECHO}`} fill={factores.geometria} fillOpacity={0.09} />
      <line x1={X0} x2={X0 + 10 * PX_M} y1={Y_RX} y2={Y_RX} stroke="#ffffff" strokeOpacity={0.28} />
      {Array.from({ length: 11 }, (_, m) => (
        <line key={m} x1={X0 + m * PX_M} x2={X0 + m * PX_M} y1={Y_RX - 2} y2={Y_RX + 2} stroke="#ffffff" strokeOpacity={0.35} />
      ))}
      <line x1={X0} y1={Y_TECHO + 2} x2={X_RX} y2={Y_RX - 2} stroke={series['chart-3']} strokeWidth={1.5} />
      <rect x={X0 - 7} y={Y_TECHO - 1} width={14} height={3} fill={series['chart-4']} />
      <line x1={X_RX} x2={X_RX} y1={Y_RX + 2} y2={Y_SUELO} stroke="#ffffff" strokeOpacity={0.25} />
      <rect x={X_RX - 4} y={Y_RX - 2} width={8} height={3} fill={base.foreground} />
    </svg>
  )
}

// --- Experimentos: claves con el color de su factor ------------------------------------------

function ChipsExperimentos() {
  const experimentos = useExperimentos()
  if (!experimentos.data) return <Skeleton className={`${ALTO} w-full rounded-md`} />
  return (
    <ul className="grid size-full grid-flow-col grid-cols-[auto_1fr] grid-rows-4 content-center gap-x-4 gap-y-0.5 px-3 py-2">
      {experimentos.data.map((e) => (
        <li key={e.clave} className="flex min-w-0 items-center gap-1.5 text-[11px] leading-4 text-muted-foreground">
          <span className="size-1.5 shrink-0 rounded-full" style={{ background: colorFactor(e.factor) }} />
          <span className="cifra shrink-0 whitespace-nowrap text-foreground">{rotuloClave(e.clave)}</span>
          {/* "Wi-Fi 5 GHz" repetiría la clave */}
          <span className="truncate">{e.clave === 'WIFI' ? '5 GHz' : (NOMBRE_CORTO[e.clave] ?? e.titulo)}</span>
        </li>
      ))}
    </ul>
  )
}

// --- Método: curva semianalítica y puntos Monte Carlo precalculados ---------------------------

function CurvaValidacion() {
  const validacion = useValidacionMc(BITS_PRECALCULO)
  if (!validacion.data) return <Skeleton className={`${ALTO} w-full rounded-md`} />
  const puntos = puntosValidacion(validacion.data.filas).toSorted((a, b) => a.snrDb - b.snrDb)
  const { dominio } = decadas(puntos.flatMap((p) => [p.berAnalitica, p.berMc]))
  const datos = puntos.map((p) => ({ snr: p.snrDb, analitica: p.berAnalitica, mc: p.berMc }))
  return (
    <ChartContainer config={{}} className="aspect-auto size-full">
      <ComposedChart data={datos} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
        <XAxis hide type="number" dataKey="snr" domain={['dataMin', 'dataMax']} />
        <YAxis hide scale="log" domain={dominio} allowDataOverflow />
        <Line dataKey="analitica" stroke={series['chart-1']} strokeWidth={1.5} dot={false} isAnimationActive={false} />
        <Scatter dataKey="mc" fill={series['chart-2']} shape="diamond" isAnimationActive={false} />
      </ComposedChart>
    </ChartContainer>
  )
}

export function MiniaturaEntrada({ tipo }: { tipo: Miniatura }) {
  return (
    <div className={`${ALTO} overflow-hidden rounded-md border border-border bg-lienzo`} aria-hidden>
      {tipo === 'escena' && <EsquemaEscena />}
      {tipo === 'mapa' && <MiniGrafico clave="E5" usaModoPolvo alto="h-full" />}
      {tipo === 'experimentos' && <ChipsExperimentos />}
      {tipo === 'validacion' && <CurvaValidacion />}
    </div>
  )
}
