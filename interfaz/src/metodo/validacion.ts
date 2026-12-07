/**
 * Validación Monte Carlo de Método: puntos (BER semianalítica frente a BER Monte Carlo con su IC de
 * Wilson), veredicto y eje logarítmico. Mismas reglas que app/core/data.py (mc_validation_table):
 * un punto está "dentro" si la BER semianalítica cae en el IC 95 % del Monte Carlo y tiene errores
 * suficientes con 100 o más. Funciones puras: las prueba validacion.test.ts.
 */

import type { Fila } from '@/experimentos/resultados'

export const MIN_ERRORES = 100
export const SEMILLA_PRECALCULO = 42
/** Bits del precálculo que abre Método (y la miniatura de Inicio). */
export const BITS_PRECALCULO = 1_000_000

export const OPCIONES_BITS = [
  { valor: 100_000, texto: '100 k' },
  { valor: 1_000_000, texto: '1 M' },
  { valor: 3_000_000, texto: '3 M' },
] as const

export interface PuntoValidacion {
  beta: number
  snrDb: number
  berAnalitica: number
  berMc: number
  icInf: number
  icSup: number
  errores: number
  dentro: boolean
  suficientes: boolean
}

export function puntosValidacion(filas: Fila[]): PuntoValidacion[] {
  return filas.flatMap((f) => {
    const { beta_por_m: beta, snr_db_media: snrDb, ber_media: berAnalitica, ber_mc: berMc, ber_mc_ic_inf: icInf, ber_mc_ic_sup: icSup, errores_mc: errores } = f
    if ([beta, snrDb, berAnalitica, berMc, icInf, icSup, errores].some((v) => v === null || v === undefined)) return []
    return [{
      beta: beta!, snrDb: snrDb!, berAnalitica: berAnalitica!, berMc: berMc!, icInf: icInf!, icSup: icSup!, errores: errores!,
      dentro: berAnalitica! >= icInf! && berAnalitica! <= icSup!,
      suficientes: errores! >= MIN_ERRORES,
    }]
  })
}

/** Probabilidad de que k o más de n puntos queden fuera de un IC del 95 % solo por azar. */
export function probabilidadFuera(n: number, k: number, p = 0.05): number {
  let acumulada = 0
  let combinaciones = 1
  for (let i = 0; i < k; i++) {
    if (i > 0) combinaciones = (combinaciones * (n - i + 1)) / i
    acumulada += combinaciones * p ** i * (1 - p) ** (n - i)
  }
  return Math.max(0, 1 - acumulada)
}

export interface Veredicto {
  dentro: number
  total: number
  /** Como mucho un punto fuera: lo esperable con un IC del 95 % y siete puntos. */
  correcto: boolean
  /** Probabilidad de que dos o más puntos queden fuera por azar. */
  pDosOMas: number
  minErrores: number
  conPocosErrores: number
}

export function veredicto(puntos: PuntoValidacion[]): Veredicto {
  const dentro = puntos.filter((p) => p.dentro).length
  return {
    dentro,
    total: puntos.length,
    correcto: puntos.length - dentro <= 1,
    pDosOMas: probabilidadFuera(puntos.length, 2),
    minErrores: puntos.length ? Math.min(...puntos.map((p) => p.errores)) : 0,
    conPocosErrores: puntos.filter((p) => !p.suficientes).length,
  }
}

/** 10^n exacto: `10 ** n` no lo es para exponentes negativos (10 ** -4 = 0.00009999999999999999). */
const potencia = (n: number) => Number(`1e${n}`)

/**
 * Eje log de la BER ajustado a las décadas que ocupan los datos (puntos con su IC y curva): con
 * BER entre 10⁻⁵ y 10⁻² las décadas fijas de 10⁻¹² a 1 dejarían los puntos en una franja estrecha.
 */
export function decadas(valores: number[]): { dominio: [number, number]; marcas: number[] } {
  const positivos = valores.filter((v) => Number.isFinite(v) && v > 0)
  if (positivos.length === 0) return { dominio: [1e-6, 1], marcas: [1e-6, 1e-4, 1e-2, 1] }
  let inferior = Math.floor(Math.log10(Math.min(...positivos)))
  const superior = Math.max(Math.ceil(Math.log10(Math.max(...positivos))), inferior + 1)
  if (superior - inferior < 2) inferior -= 1
  const marcas = Array.from({ length: superior - inferior + 1 }, (_, i) => potencia(inferior + i))
  return { dominio: [potencia(inferior), potencia(superior)], marcas }
}

/** SNR de la curva analítica: la de los puntos con medio dB de margen, como la app actual. */
export function rangoSnr(puntos: PuntoValidacion[]): [number, number] | null {
  if (puntos.length === 0) return null
  const snr = puntos.map((p) => p.snrDb)
  return [Math.min(...snr) - 0.5, Math.max(...snr) + 0.5]
}
