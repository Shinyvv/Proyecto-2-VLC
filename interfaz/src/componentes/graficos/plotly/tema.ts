/**
 * Estilo de Plotly con los tokens del tema oscuro (fase 1, 6.3): fondo transparente, Geist,
 * rejilla y ejes tenues, colores de la paleta y la rampa secuencial de la BER (F4).
 */

import { base, neutrosGrafico, rampaBer } from '@/tema/tokens'
import * as formato from '@/lib/formato'

import type { Layout } from './plotly'

export const FUENTE_SANS = '"Geist Variable", ui-sans-serif, system-ui, sans-serif'
export const FUENTE_MONO = '"Geist Mono Variable", ui-monospace, monospace'

/** Rampa como escala de Plotly: oscuro = BER baja (enlace bueno), claro = BER alta. */
export const ESCALA_BER: [number, string][] = rampaBer.map((c, i) => [i / (rampaBer.length - 1), c])

/** Marcas del eje log₁₀ BER con superíndices reales. */
export const MARCAS_LOG_BER = [-12, -9, -6, -3, 0]
export const TEXTOS_LOG_BER = MARCAS_LOG_BER.map((e) => (e === 0 ? '1' : `10${formato.superindice(e)}`))

export const EJE_PLOTLY = {
  color: neutrosGrafico.marcas,
  gridcolor: neutrosGrafico.rejilla,
  linecolor: neutrosGrafico.ejes,
  zerolinecolor: neutrosGrafico.ejes,
  tickfont: { family: FUENTE_MONO, size: 10, color: neutrosGrafico.marcas },
  title: { font: { family: FUENTE_SANS, size: 11, color: base.mutedForeground } },
  automargin: true,
} as const

export function disenoBase(): Partial<Layout> {
  return {
    paper_bgcolor: 'rgba(0,0,0,0)',
    plot_bgcolor: 'rgba(0,0,0,0)',
    font: { family: FUENTE_SANS, size: 11, color: base.foreground },
    margin: { l: 56, r: 12, t: 8, b: 40 },
    hoverlabel: {
      bgcolor: base.popover,
      bordercolor: 'rgba(255,255,255,0.14)',
      font: { family: FUENTE_SANS, size: 12, color: base.foreground },
      align: 'left',
    },
    showlegend: false,
  }
}

/** Barra de color compacta a la derecha del mapa. */
export function barraColor(titulo: string, marcas?: { valores: number[]; textos: string[] }) {
  return {
    title: { text: titulo, side: 'right' as const, font: { family: FUENTE_SANS, size: 11, color: base.mutedForeground } },
    thickness: 10,
    len: 1,
    outlinewidth: 0,
    tickfont: { family: FUENTE_MONO, size: 10, color: neutrosGrafico.marcas },
    ...(marcas && { tickvals: marcas.valores, ticktext: marcas.textos }),
  }
}
