/**
 * Envoltorio mínimo de Plotly para React (componente propio: shadcn no tiene Plotly y
 * react-plotly.js arrastraría el paquete completo). Dibuja con Plotly.react, que solo actualiza
 * lo que cambia, y libera el gráfico al desmontar. Sin barra de Plotly ni logotipo (fase 1, 6.3).
 */

import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'

import Plotly, { type Config, type Data, type Layout, type PlotlyHTMLElement, type PlotMouseEvent } from './plotly'

const CONFIGURACION: Partial<Config> = {
  displayModeBar: false,
  displaylogo: false,
  responsive: true,
  scrollZoom: false,
  doubleClick: false,
}

interface Props {
  datos: Data[]
  diseno: Partial<Layout>
  className?: string
  /** Clic en un punto o celda: coordenadas del dato y posición del ratón dentro del gráfico. */
  alHacerClic?: (punto: { x: number; y: number; cx: number; cy: number }) => void
  /** Nodo del gráfico, para exportar el PNG con Plotly (descargarPngPlotly). */
  ref?: Ref<PlotlyHTMLElement | null>
  etiqueta: string
}

export function GraficoPlotly({ datos, diseno, className, alHacerClic, ref, etiqueta }: Props) {
  const nodo = useRef<HTMLDivElement>(null)
  const clic = useRef(alHacerClic)

  useImperativeHandle(ref, () => nodo.current as unknown as PlotlyHTMLElement, [])

  useEffect(() => {
    clic.current = alHacerClic
  }, [alHacerClic])

  useEffect(() => {
    const div = nodo.current
    if (!div) return
    void Plotly.react(div, datos, diseno, CONFIGURACION)
  }, [datos, diseno])

  useEffect(() => {
    const div = nodo.current as unknown as PlotlyHTMLElement | null
    if (!div) return undefined
    const alClic = (e: PlotMouseEvent) => {
      const p = e.points[0]
      if (!p || !clic.current) return
      const caja = div.getBoundingClientRect()
      const raton = e.event as MouseEvent | undefined
      clic.current({
        x: Number(p.x),
        y: Number(p.y),
        cx: (raton?.clientX ?? caja.left + caja.width / 2) - caja.left,
        cy: (raton?.clientY ?? caja.top + caja.height / 2) - caja.top,
      })
    }
    // Plotly.react puede no haber terminado: el evento se engancha al nodo y Plotly lo respeta
    const conEventos = div as PlotlyHTMLElement & { removeAllListeners?: (evento: string) => void }
    conEventos.on('plotly_click', alClic)
    return () => {
      conEventos.removeAllListeners?.('plotly_click')
      Plotly.purge(div)
    }
  }, [])

  return <div ref={nodo} className={className} role="img" aria-label={etiqueta} />
}
