/**
 * Parámetros de Explorar: rangos y pasos de los controles (los mismos de app/core/params.py y de la
 * app Streamlit), escala no lineal de β y detección de cambios respecto del escenario cargado.
 */

import type { Esquemas } from '@/api/cliente'
import * as formato from '@/lib/formato'

export type Parametros = Esquemas['ParametrosEscenario']
export type ModeloPolvo = Parametros['modelo_polvo']
export type CampoParametro = Exclude<keyof Parametros, 'escenario'>

/** Separación vertical LED-receptor de todos los escenarios (techo 5 m, receptor a 1 m). */
export const DZ_M = 4
/** Desplazamiento lateral máximo: media nave (20 m). */
export const X_MAX_M = 10
export const D_MAX_M = Math.round(Math.hypot(DZ_M, X_MAX_M) * 100) / 100 // 10.77

export interface Rango {
  min: number
  max: number
  paso: number
}

export const RANGOS = {
  beta_por_m: { min: 0, max: 0.5, paso: 0.005 },
  beta_por_m_extendido: { min: 0, max: 1.5, paso: 0.005 },
  sigma_ln: { min: 0, max: 1, paso: 0.05 },
  beta_max_por_m: { min: 0.05, max: 3, paso: 0.05 },
  p_b: { min: 0, max: 1, paso: 0.01 },
  t_a_c: { min: -10, max: 85, paso: 1 },
  fov_grados: { min: 10, max: 90, paso: 1 },
  distancia_m: { min: DZ_M, max: D_MAX_M, paso: 0.05 },
  p_t_w: { min: 0.1, max: 5, paso: 0.1 },
  i_bg_ma: { min: 0, max: 10, paso: 0.1 },
} satisfies Record<string, Rango>

export const OPCIONES_REALIZACIONES = [100, 200, 500, 1000, 2000, 5000] as const
export const SEMILLA_MAX = 2 ** 31 - 1

export const MODELOS_POLVO: { valor: ModeloPolvo; texto: string }[] = [
  { valor: 'fijo', texto: 'Fijo' },
  { valor: 'lognormal', texto: 'Lognormal' },
  { valor: 'beta', texto: 'Beta' },
]

/** Redondea al paso del control (evita 0.30000000000000004 y mejora los aciertos de caché). */
export function alPaso(valor: number, paso: number): number {
  const decimales = Math.max(0, -Math.floor(Math.log10(paso)) + 1)
  return Number((Math.round(valor / paso) * paso).toFixed(decimales))
}

export function acotar(valor: number, { min, max }: { min: number; max: number }): number {
  return Math.min(max, Math.max(min, valor))
}

// --- Escala de raíz cuadrada para β (P24): la mitad del recorrido cubre 0 a 0.125 m⁻¹ --------

/** Posición del deslizador (0 a 1) para un β dentro de [0, max]. */
export function posicionBeta(beta: number, max: number): number {
  return Math.sqrt(acotar(beta, { min: 0, max }) / max)
}

/** β para una posición del deslizador (0 a 1), redondeado al paso. */
export function betaDePosicion(posicion: number, max: number): number {
  return alPaso(max * acotar(posicion, { min: 0, max: 1 }) ** 2, RANGOS.beta_por_m.paso)
}

/** Marcas del deslizador de β en el rango normal. */
export const MARCAS_BETA = [0.05, 0.1, 0.2, 0.3, 0.5]

// --- Distancia y desplazamiento --------------------------------------------------------------

export function desplazamientoDe(distancia: number): number {
  return Math.sqrt(Math.max(0, distancia ** 2 - DZ_M ** 2))
}

export function distanciaDe(desplazamiento: number): number {
  return Math.round(Math.hypot(DZ_M, acotar(desplazamiento, { min: 0, max: X_MAX_M })) * 100) / 100
}

// --- Cambios respecto del escenario -------------------------------------------------------------

export const ETIQUETAS: Record<CampoParametro, string> = {
  modelo_polvo: 'Modelo de polvo',
  beta_por_m: 'β',
  sigma_ln: 'σ_ln',
  beta_max_por_m: 'β máximo',
  p_b: 'p_b',
  t_a_c: 'T_a',
  fov_grados: 'FOV',
  distancia_m: 'd',
  p_t_w: 'P_t',
  i_bg_ma: 'I_bg',
  realizaciones: 'Realizaciones',
  semilla: 'Semilla',
}

const CAMPOS = Object.keys(ETIQUETAS) as CampoParametro[]

export function textoValor(campo: CampoParametro, v: Parametros[CampoParametro]): string {
  if (typeof v === 'string') return MODELOS_POLVO.find((m) => m.valor === v)?.texto ?? v
  switch (campo) {
    case 'beta_por_m':
    case 'beta_max_por_m':
      return formato.beta(v, 3)
    case 't_a_c':
      return formato.temperatura(v)
    case 'fov_grados':
      return formato.angulo(v, 0)
    case 'distancia_m':
      return formato.distancia(v)
    case 'p_t_w':
      return formato.conUnidad(v, 'W', 1)
    case 'i_bg_ma':
      return formato.conUnidad(v, 'mA', 1)
    case 'sigma_ln':
    case 'p_b':
      return formato.numero(v, 2)
    default:
      return String(v)
  }
}

export interface Cambio {
  campo: CampoParametro
  etiqueta: string
  antes: string
  ahora: string
}

/** Campos que difieren entre dos estados, con texto listo para el tooltip de "Modificado". */
export function cambios(referencia: Parametros, actual: Parametros): Cambio[] {
  return CAMPOS.filter((c) => referencia[c] !== actual[c]).map((c) => ({
    campo: c,
    etiqueta: ETIQUETAS[c],
    antes: textoValor(c, referencia[c]),
    ahora: textoValor(c, actual[c]),
  }))
}

export function iguales(a: Parametros | null, b: Parametros | null): boolean {
  if (a === b) return true
  if (a === null || b === null) return false
  return a.escenario === b.escenario && cambios(a, b).length === 0
}

/** Mismos parámetros salvo la distancia (la curva y la geometría de la API no dependen de ella). */
export function sinDistancia(p: Parametros, distanciaFija: number): Parametros {
  return { ...p, distancia_m: distanciaFija }
}
