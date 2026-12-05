/**
 * Mapas de Región operativa con Plotly (P17: paquete parcial, cargado con lazy).
 * 2D: log₁₀ BER y outage como mapas de calor, con la frontera BER = 10⁻³ en blanco sobre los dos.
 * 3D: superficie (d, β, log₁₀ BER) con un plano translúcido en 10⁻³.
 * El punto de Explorar se dibuja como círculo abierto cuando el mapa corresponde a su escenario.
 * Al pasar sobre una celda, sus valores exactos; al hacer clic, un Popover con lo que pinta la página.
 */

import { useMemo, useRef, useState, type ReactNode } from 'react'

import { MarcoGrafico } from '@/componentes/graficos/comun'
import { GraficoPlotly } from '@/componentes/graficos/plotly/GraficoPlotly'
import { descargarPngPlotly } from '@/componentes/graficos/plotly/png'
import type { Data, Layout, PlotlyHTMLElement } from '@/componentes/graficos/plotly/plotly'
import { barraColor, disenoBase, EJE_PLOTLY, ESCALA_BER, MARCAS_LOG_BER, TEXTOS_LOG_BER } from '@/componentes/graficos/plotly/tema'
import { Popover, PopoverAnchor, PopoverContent } from '@/componentes/ui/popover'
import * as formato from '@/lib/formato'
import { base, neutrosGrafico } from '@/tema/tokens'

import { celdaCercana, interpolarLogBer, LOG_BER_MAX, LOG_BER_MIN, type Malla } from './datos'
import type { Vista } from './estado'

export interface Celda {
  i: number
  j: number
}

interface Props {
  malla: Malla
  vista: Vista
  /** Punto de Explorar; null si no se marca (el mapa no es de su escenario o cae fuera). */
  punto: { beta: number; d: number } | null
  /** Alto de cada gráfico en píxeles. */
  alto: number
  nombreBase: string
  alDescargarCsv?: () => Promise<void>
  /** Contenido del Popover de una celda. */
  contenidoCelda: (celda: Celda, cerrar: () => void) => ReactNode
}

type Panel = 'ber' | 'outage' | 'superficie'

const BLANCO = '#ffffff'
const SOMBRA = 'rgba(6, 6, 8, 0.75)'
const UMBRAL_LOG = -3

const MARCAS_BER = MARCAS_LOG_BER.filter((v) => v <= LOG_BER_MAX)
const TEXTOS_BER = TEXTOS_LOG_BER.slice(0, MARCAS_BER.length)
const MARCAS_OUTAGE = [0, 0.25, 0.5, 0.75, 1]

function eje(titulo: string, extra: Record<string, unknown> = {}) {
  return { ...EJE_PLOTLY, title: { ...EJE_PLOTLY.title, text: titulo }, ...extra }
}

function ejeEscena(titulo: string, extra: Record<string, unknown> = {}) {
  return {
    title: { text: titulo, font: EJE_PLOTLY.title.font },
    color: neutrosGrafico.marcas,
    gridcolor: 'rgba(255,255,255,0.10)',
    linecolor: neutrosGrafico.ejes,
    zerolinecolor: neutrosGrafico.ejes,
    tickfont: EJE_PLOTLY.tickfont,
    showbackground: false,
    showspikes: false,
    ...extra,
  }
}

const textoPunto = (p: { beta: number; d: number }) => `Tu punto<br>β = ${formato.beta(p.beta, 2)} · d = ${formato.distancia(p.d)}<extra></extra>`

/** Frontera BER = 10⁻³: línea oscura debajo y blanca encima, para que se lea sobre cualquier color. */
function frontera(m: Malla): Data[] {
  const linea = (ancho: number, color: string): Data =>
    ({
      type: 'contour',
      x: m.ds,
      y: m.betas,
      z: m.logBer,
      autocontour: false,
      contours: { coloring: 'none', start: UMBRAL_LOG, end: UMBRAL_LOG, size: 1, showlabels: false },
      line: { color, width: ancho, smoothing: 0.8 },
      showscale: false,
      hoverinfo: 'skip',
    }) as Data
  return [linea(5, SOMBRA), linea(2.5, BLANCO)]
}

function marcaPunto(p: { beta: number; d: number }): Data[] {
  const marca = (ancho: number, color: string, hover: boolean): Data =>
    ({
      type: 'scatter',
      mode: 'markers',
      x: [p.d],
      y: [p.beta],
      marker: { symbol: 'circle-open', size: 16, color, line: { width: ancho, color } },
      ...(hover ? { hovertemplate: textoPunto(p) } : { hoverinfo: 'skip' }),
    }) as Data
  return [marca(5, SOMBRA, false), marca(2.5, BLANCO, true)]
}

function mapaCalor(m: Malla, metrica: 'ber' | 'outage'): Data {
  const comun = { type: 'heatmap', x: m.ds, y: m.betas, text: m.textos, hovertemplate: '%{text}<extra></extra>', colorscale: ESCALA_BER }
  return (
    metrica === 'ber'
      ? { ...comun, z: m.logBer, zmin: LOG_BER_MIN, zmax: LOG_BER_MAX, colorbar: barraColor('BER', { valores: MARCAS_BER, textos: TEXTOS_BER }) }
      : {
          ...comun,
          z: m.outage,
          zmin: 0,
          zmax: 1,
          colorbar: barraColor('Outage', { valores: MARCAS_OUTAGE, textos: MARCAS_OUTAGE.map((v) => formato.numero(v, 2)) }),
        }
  ) as Data
}

function trazas2d(m: Malla, metrica: 'ber' | 'outage', beta: number | null, d: number | null): Data[] {
  return [mapaCalor(m, metrica), ...frontera(m), ...(beta !== null && d !== null ? marcaPunto({ beta, d }) : [])]
}

function diseno2d(): Partial<Layout> {
  return {
    ...disenoBase(),
    margin: { l: 52, r: 4, t: 4, b: 36 },
    xaxis: eje('Distancia d (m)', { ticks: 'outside', ticklen: 3, showgrid: false }),
    yaxis: eje('β medio (m⁻¹)', { ticks: 'outside', ticklen: 3, showgrid: false }),
  } as Partial<Layout>
}

function datos3d(m: Malla, punto: Props['punto']): Data[] {
  const sinResalte = { highlight: false }
  const superficie = {
    type: 'surface',
    x: m.ds,
    y: m.betas,
    z: m.logBer,
    text: m.textos,
    hovertemplate: '%{text}<extra></extra>',
    colorscale: ESCALA_BER,
    cmin: LOG_BER_MIN,
    cmax: LOG_BER_MAX,
    colorbar: barraColor('BER', { valores: MARCAS_BER, textos: TEXTOS_BER }),
    contours: {
      x: sinResalte,
      y: sinResalte,
      z: { show: true, start: UMBRAL_LOG, end: UMBRAL_LOG, size: 1, color: BLANCO, width: 4, usecolormap: false, highlight: false },
    },
    lighting: { ambient: 0.9, diffuse: 0.35, specular: 0.04, roughness: 0.95 },
  }
  const [d0, d1] = [m.ds[0], m.ds[m.ds.length - 1]]
  const [b0, b1] = [m.betas[0], m.betas[m.betas.length - 1]]
  const plano = {
    type: 'surface',
    x: [d0, d1],
    y: [b0, b1],
    z: [
      [UMBRAL_LOG, UMBRAL_LOG],
      [UMBRAL_LOG, UMBRAL_LOG],
    ],
    opacity: 0.22,
    colorscale: [
      [0, BLANCO],
      [1, BLANCO],
    ],
    showscale: false,
    hoverinfo: 'skip',
    contours: { x: sinResalte, y: sinResalte, z: sinResalte },
  }
  const trazas = [superficie, plano] as Data[]
  const z = punto && interpolarLogBer(m, punto.beta, punto.d)
  if (punto && z !== null) {
    trazas.push({
      type: 'scatter3d',
      mode: 'markers',
      x: [punto.d],
      y: [punto.beta],
      z: [z + 0.25],
      marker: { symbol: 'circle', size: 6, color: BLANCO, line: { color: base.background, width: 2 } },
      hovertemplate: textoPunto(punto),
    } as Data)
  }
  return trazas
}

function diseno3d(): Partial<Layout> {
  return {
    ...disenoBase(),
    margin: { l: 0, r: 0, t: 0, b: 0 },
    scene: {
      xaxis: ejeEscena('d (m)'),
      yaxis: ejeEscena('β (m⁻¹)'),
      zaxis: ejeEscena('BER', { range: [LOG_BER_MIN, 0], tickvals: MARCAS_BER, ticktext: TEXTOS_BER }),
      aspectmode: 'manual',
      // El panel es ancho y bajo: la caja se estira en d y la cámara se acerca para llenarlo
      aspectratio: { x: 2.1, y: 1.15, z: 0.7 },
      camera: { eye: { x: 1.05, y: -1.95, z: 0.75 }, center: { x: 0, y: 0, z: -0.15 } },
      bgcolor: 'rgba(0,0,0,0)',
    },
  } as Partial<Layout>
}

/** Rótulo de la frontera y del punto, junto a los botones del gráfico. */
function Leyenda({ conPunto }: { conPunto: boolean }) {
  return (
    <span className="mr-2 text-[11px] text-muted-foreground">
      Blanca: frontera BER = 10⁻³{conPunto && ' · círculo: tu punto'}
    </span>
  )
}

interface PropsPanel {
  panel: Panel
  titulo: string
  etiqueta: string
  datos: Data[]
  diseno: Partial<Layout>
  alto: number
  nombreBase: string
  alDescargarCsv?: () => Promise<void>
  acciones?: ReactNode
  alHacerClic: (panel: Panel, p: { x: number; y: number; cx: number; cy: number }) => void
  /** Ancla del Popover si la celda pulsada es de este panel. */
  ancla: ReactNode
}

function PanelMapa({ panel, titulo, etiqueta, datos, diseno, alto, nombreBase, alDescargarCsv, acciones, alHacerClic, ancla }: PropsPanel) {
  const grafico = useRef<PlotlyHTMLElement | null>(null)
  const nombre = `${nombreBase}_${panel}.png`
  return (
    <MarcoGrafico
      titulo={titulo}
      nombrePng={nombre}
      alDescargarPng={() => descargarPngPlotly(grafico.current, nombre)}
      alDescargarCsv={alDescargarCsv}
      acciones={acciones}
      className="min-w-0"
    >
      <div className="relative" style={{ height: alto }}>
        <GraficoPlotly ref={grafico} datos={datos} diseno={diseno} alHacerClic={(p) => alHacerClic(panel, p)} etiqueta={etiqueta} className="size-full" />
        {ancla}
      </div>
    </MarcoGrafico>
  )
}

export default function MapaRegion({ malla, vista, punto, alto, nombreBase, alDescargarCsv, contenidoCelda }: Props) {
  const [celda, setCelda] = useState<(Celda & { panel: Panel; cx: number; cy: number }) | null>(null)

  // La página crea el punto en cada render: las trazas dependen de sus valores, no del objeto
  const pb = punto?.beta ?? null
  const pd = punto?.d ?? null
  const datosBer = useMemo(() => trazas2d(malla, 'ber', pb, pd), [malla, pb, pd])
  const datosOutage = useMemo(() => trazas2d(malla, 'outage', pb, pd), [malla, pb, pd])
  const datosSuperficie = useMemo(() => (vista === '3d' ? datos3d(malla, pb === null || pd === null ? null : { beta: pb, d: pd }) : []), [malla, pb, pd, vista])
  const disenoPlano = useMemo(() => diseno2d(), [])
  const disenoSuperficie = useMemo(() => diseno3d(), [])

  const alHacerClic = (panel: Panel, p: { x: number; y: number; cx: number; cy: number }) => {
    const c = celdaCercana(malla, p.y, p.x)
    if (c) setCelda({ i: c.i, j: c.j, panel, cx: p.cx, cy: p.cy })
  }

  const ancla = (panel: Panel) =>
    celda?.panel === panel && (
      <PopoverAnchor asChild>
        <span className="pointer-events-none absolute size-px" style={{ left: celda.cx, top: celda.cy }} aria-hidden />
      </PopoverAnchor>
    )

  const comun = { alto, nombreBase, alDescargarCsv, alHacerClic }
  const leyenda = <Leyenda conPunto={punto !== null} />

  return (
    <Popover open={celda !== null} onOpenChange={(abierto) => !abierto && setCelda(null)}>
      {vista === '2d' ? (
        <div className="grid grid-cols-2 gap-4">
          <PanelMapa
            {...comun}
            panel="ber"
            titulo="BER promedio (escala log₁₀)"
            etiqueta="Mapa de calor de la BER según β y la distancia"
            datos={datosBer}
            diseno={disenoPlano}
            acciones={leyenda}
            ancla={ancla('ber')}
          />
          <PanelMapa
            {...comun}
            panel="outage"
            titulo="Probabilidad de interrupción"
            etiqueta="Mapa de calor del outage según β y la distancia"
            datos={datosOutage}
            diseno={disenoPlano}
            ancla={ancla('outage')}
          />
        </div>
      ) : (
        <PanelMapa
          {...comun}
          panel="superficie"
          titulo="BER promedio (escala log₁₀) · arrastra para girar"
          etiqueta="Superficie de la BER según β y la distancia, con el plano BER = 10⁻³"
          datos={datosSuperficie}
          diseno={disenoSuperficie}
          acciones={leyenda}
          ancla={ancla('superficie')}
        />
      )}
      <PopoverContent side="right" align="center" sideOffset={10} className="w-64 p-3">
        {celda && contenidoCelda(celda, () => setCelda(null))}
      </PopoverContent>
    </Popover>
  )
}
