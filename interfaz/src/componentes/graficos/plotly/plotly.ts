/**
 * Plotly parcial (P17): núcleo más mapa de calor, contornos, superficie y dispersión 3D.
 * Solo lo importa Región operativa, que se carga de forma diferida.
 */

import './entorno' // antes que Plotly: define `global`
import nucleo from 'plotly.js/lib/core'
import contour from 'plotly.js/lib/contour'
import heatmap from 'plotly.js/lib/heatmap'
import scatter3d from 'plotly.js/lib/scatter3d'
import surface from 'plotly.js/lib/surface'
import type * as TiposPlotly from 'plotly.js'

const Plotly = nucleo as typeof TiposPlotly
Plotly.register([heatmap, contour, surface, scatter3d])

export default Plotly
export type { Config, Data, Layout, PlotlyHTMLElement, PlotMouseEvent } from 'plotly.js'
