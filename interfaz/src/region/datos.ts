/**
 * Datos de Región operativa: la malla β × d de E5 (o del escenario del usuario) como matrices para
 * Plotly, textos del tooltip de cada celda y la situación del punto actual de Explorar.
 * Funciones puras: las prueba region.test.ts.
 */

import type { Esquemas } from '@/api/cliente'
import { claveResultado, type ResultadoElegido, type ResultadoTabla } from '@/experimentos/resultados'
import { ETIQUETAS, textoValor, type CampoParametro, type Parametros } from '@/explorar/parametros'
import * as formato from '@/lib/formato'

type Fila = Esquemas['FilaResultado']
type Diferencia = Esquemas['Diferencia']

/** Piso y techo de la BER en el mapa (escala log₁₀). */
export const LOG_BER_MIN = -12
export const LOG_BER_MAX = Math.log10(0.5)

export interface Malla {
  /** Distancias (columnas, eje x) y β (filas, eje y), ordenadas de menor a mayor. */
  ds: number[]
  betas: number[]
  logBer: (number | null)[][]
  outage: (number | null)[][]
  /** Texto del tooltip de cada celda (β, d, BER, outage con IC). */
  textos: string[][]
  /** Fila de resultados de cada celda, para el Popover. */
  celdas: (Fila | null)[][]
}

export function malla(filas: Fila[]): Malla {
  const ds = [...new Set(filas.map((f) => f.distancia_m).filter((v): v is number => v !== null && v !== undefined))].sort((a, b) => a - b)
  const betas = [...new Set(filas.map((f) => f.beta_por_m).filter((v): v is number => v !== null && v !== undefined))].sort((a, b) => a - b)
  const indice = new Map(filas.map((f) => [`${f.beta_por_m}|${f.distancia_m}`, f]))
  const logBer: (number | null)[][] = []
  const outage: (number | null)[][] = []
  const textos: string[][] = []
  const celdas: (Fila | null)[][] = []
  for (const b of betas) {
    const filaBer: (number | null)[] = []
    const filaOut: (number | null)[] = []
    const filaTxt: string[] = []
    const filaCeldas: (Fila | null)[] = []
    for (const d of ds) {
      const f = indice.get(`${b}|${d}`)
      filaCeldas.push(f ?? null)
      const ber = f?.ber_media
      filaBer.push(ber === null || ber === undefined ? null : Math.min(Math.max(Math.log10(Math.max(ber, 1e-300)), LOG_BER_MIN), LOG_BER_MAX))
      filaOut.push(f?.outage ?? null)
      filaTxt.push(
        f
          ? `β = ${formato.beta(b, 2)} · d = ${formato.distancia(d)}<br>BER ${formato.ber(ber)}<br>Outage ${formato.outage(f.outage)} ${formato.intervalo(f.outage_ic_inf, f.outage_ic_sup)}`
          : '',
      )
    }
    logBer.push(filaBer)
    outage.push(filaOut)
    textos.push(filaTxt)
    celdas.push(filaCeldas)
  }
  return { ds, betas, logBer, outage, textos, celdas }
}

const CACHE_MALLAS = new WeakMap<ResultadoTabla, Malla>()

/** Malla de un resultado, calculada una vez por resultado (los resultados no cambian). */
export function mallaDe(r: ResultadoTabla): Malla {
  let m = CACHE_MALLAS.get(r)
  if (!m) {
    m = malla(r.filas)
    CACHE_MALLAS.set(r, m)
  }
  return m
}

/** Celda de la malla más cercana a un punto (β, d), con sus valores. */
export function celdaCercana(m: Malla, beta: number, d: number): { i: number; j: number; beta: number; d: number } | null {
  if (m.betas.length === 0 || m.ds.length === 0) return null
  const cercano = (lista: number[], v: number) => lista.reduce((mejor, x, k) => (Math.abs(x - v) < Math.abs(lista[mejor] - v) ? k : mejor), 0)
  const i = cercano(m.betas, beta)
  const j = cercano(m.ds, d)
  return { i, j, beta: m.betas[i], d: m.ds[j] }
}

/** El punto cae dentro del rectángulo de la malla (con media celda de margen). */
export function dentroDeMalla(m: Malla, beta: number, d: number): boolean {
  if (m.betas.length < 2 || m.ds.length < 2) return false
  const pasoB = (m.betas[1] - m.betas[0]) / 2
  const pasoD = (m.ds[1] - m.ds[0]) / 2
  return beta >= m.betas[0] - pasoB && beta <= m.betas[m.betas.length - 1] + pasoB && d >= m.ds[0] - pasoD && d <= m.ds[m.ds.length - 1] + pasoD
}

/** Índice del intervalo [lista[k], lista[k+1]] que contiene v (acotado a los extremos) y su peso. */
function tramo(lista: number[], v: number): { k: number; t: number } {
  if (lista.length < 2) return { k: 0, t: 0 }
  let k = 0
  while (k < lista.length - 2 && v > lista[k + 1]) k++
  const t = (v - lista[k]) / (lista[k + 1] - lista[k])
  return { k, t: Math.min(Math.max(t, 0), 1) }
}

/**
 * log₁₀ BER en (β, d) interpolado entre las cuatro celdas vecinas, como dibuja Plotly la
 * superficie: sitúa el punto del usuario sobre ella en la vista 3D.
 */
export function interpolarLogBer(m: Malla, beta: number, d: number): number | null {
  if (m.betas.length < 2 || m.ds.length < 2) return null
  const { k: i, t: u } = tramo(m.betas, beta)
  const { k: j, t: v } = tramo(m.ds, d)
  const z = [m.logBer[i]?.[j], m.logBer[i]?.[j + 1], m.logBer[i + 1]?.[j], m.logBer[i + 1]?.[j + 1]]
  if (z.some((x) => x === null || x === undefined)) return null
  const [a, b, c, e] = z as number[]
  return (1 - u) * ((1 - v) * a + v * b) + u * ((1 - v) * c + v * e)
}

/** Parámetros que comparan los mapas (además de β y d), como CAMPOS_REGION de app/core/data.py. */
export const CAMPOS_REGION: CampoParametro[] = ['modelo_polvo', 'sigma_ln', 'fov_grados', 'p_b', 't_a_c', 'p_t_w', 'i_bg_ma']

/** "Polvo lognormal, σ_ln 0.50, FOV 60°, ...": resumen del escenario con el que se calcula "Mi escenario". */
export function resumenEscenario(p: Parametros): string {
  return CAMPOS_REGION.filter((c) => c !== 'sigma_ln' || p.modelo_polvo === 'lognormal')
    .map((c) => (c === 'modelo_polvo' ? `polvo ${textoValor(c, p[c]).toLowerCase()}` : `${ETIQUETAS[c]} ${textoValor(c, p[c])}`))
    .join(', ')
}

/** "FOV (60° frente a 90°)" para cada parámetro en que el escenario difiere del mapa. */
export function textoDiferencias(difs: Diferencia[]): string[] {
  return difs.map((d) => {
    const campo = d.campo as CampoParametro
    const etiqueta = ETIQUETAS[campo] ?? d.campo
    // Los modos de polvo van en minúscula dentro de la frase: "Modelo de polvo (fijo frente a lognormal)"
    const valor = (v: number | string) => (typeof v === 'string' ? (campo in ETIQUETAS ? textoValor(campo, v as never) : v).toLowerCase() : campo in ETIQUETAS ? textoValor(campo, v as never) : String(v))
    return `${etiqueta} (${valor(d.valor)} frente a ${valor(d.referencia)})`
  })
}

/**
 * Parámetros que determinan el mapa "Mi escenario": β y d son sus ejes y las realizaciones las fija
 * la barra de Región, así que no cuentan.
 */
export function claveMiEscenario(p: Parametros): string {
  const { beta_por_m: _b, distancia_m: _d, realizaciones: _n, ...resto } = p
  return JSON.stringify(resto)
}

/** Clave del mapa "Mi escenario" recalculado para estas realizaciones. */
export function claveRegion(p: Parametros, n: number): string {
  return claveResultado('region', claveMiEscenario(p), n)
}

/**
 * Mapa "Mi escenario" guardado en la sesión: el de estas realizaciones o, si no hay, el último del
 * mismo escenario con otras (se ve con aviso, como el precalculado de E5).
 */
export function elegirMiEscenario(recalculados: Record<string, ResultadoTabla>, p: Parametros, n: number): ResultadoElegido | null {
  const exacto = recalculados[claveRegion(p, n)]
  if (exacto) return { resultado: exacto, origen: 'recalculado', coincide: true }
  const prefijo = `${claveResultado('region', claveMiEscenario(p))}|`
  const otro = Object.entries(recalculados)
    .filter(([k]) => k.startsWith(prefijo))
    .at(-1)?.[1]
  return otro ? { resultado: otro, origen: 'recalculado', coincide: false } : null
}

/** Hay algún mapa "Mi escenario" calculado en la sesión (de este u otro escenario). */
export function hayMiEscenario(recalculados: Record<string, ResultadoTabla>): boolean {
  return Object.keys(recalculados).some((k) => k.startsWith('region|'))
}

/** "β de 0 a 0.30 m⁻¹ y d de 4.50 a 9.00 m": extensión de la malla. */
export function textoExtension(m: Malla): string {
  const [b0, b1, d0, d1] = [m.betas[0], m.betas[m.betas.length - 1], m.ds[0], m.ds[m.ds.length - 1]]
  return `β de ${formato.numero(b0, 2)} a ${formato.beta(b1, 2)} y d de ${formato.numero(d0, 1)} a ${formato.distancia(d1, 1)}`
}
