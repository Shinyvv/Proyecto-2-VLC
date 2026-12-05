/** PNG de un gráfico Plotly (fase 1, P4: cada gráfico exporta su PNG; Plotly con su propio toImage). */

import { base } from '@/tema/tokens'

import Plotly, { type PlotlyHTMLElement } from './plotly'

/** PNG a resolución x2 hecho por Plotly (incluye la superficie WebGL), sobre el fondo del tema. */
export async function descargarPngPlotly(grafico: PlotlyHTMLElement | null, nombre: string): Promise<void> {
  if (!grafico) return
  const ancho = grafico.clientWidth
  const alto = grafico.clientHeight
  const url = await Plotly.toImage(grafico, { format: 'png', width: ancho, height: alto, scale: 2 } as Parameters<typeof Plotly.toImage>[1])
  const imagen = new Image()
  await new Promise<void>((resolver, rechazar) => {
    imagen.onload = () => resolver()
    imagen.onerror = () => rechazar(new Error('No se pudo generar la imagen'))
    imagen.src = url
  })
  const lienzo = document.createElement('canvas')
  lienzo.width = imagen.width
  lienzo.height = imagen.height
  const ctx = lienzo.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = base.background
  ctx.fillRect(0, 0, lienzo.width, lienzo.height)
  ctx.drawImage(imagen, 0, 0)
  const enlace = document.createElement('a')
  enlace.href = lienzo.toDataURL('image/png')
  enlace.download = nombre
  enlace.click()
}
