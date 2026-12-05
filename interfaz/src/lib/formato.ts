/**
 * Formato numérico de la interfaz: punto decimal, signo menos tipográfico, superíndices reales
 * (10⁻³, m⁻¹) y espacio fijo entre número y unidad (4.89 µW, −23.1 dBm).
 */

export const MENOS = '−'
/** Espacio no separable: el número y su unidad nunca se parten entre líneas. */
export const ESPACIO = ' '
export const SIN_DATO = '—'
/** Por debajo de este valor la BER se muestra como "< 10⁻¹²" (piso de los gráficos). */
export const PISO_BER = 1e-12

const SUPERINDICES: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻',
}

function valido(v: number | null | undefined): v is number {
  return v !== null && v !== undefined && Number.isFinite(v)
}

/** Entero en superíndice: -3 da "⁻³". */
export function superindice(n: number): string {
  return String(Math.trunc(n)).split('').map((c) => SUPERINDICES[c]).join('')
}

/** Número con decimales fijos y signo menos tipográfico; nunca "−0.0". */
export function numero(v: number, decimales: number): string {
  const texto = v.toFixed(decimales)
  return Number(texto) === 0 ? texto.replace('-', '') : texto.replace('-', MENOS)
}

export function conUnidad(v: number | null | undefined, unidad: string, decimales: number): string {
  return valido(v) ? `${numero(v, decimales)}${ESPACIO}${unidad}` : SIN_DATO
}

/** Notación científica con superíndice: 0.0104 da "1.0·10⁻²". */
export function potenciaDiez(v: number, decimalesMantisa = 1): string {
  if (v === 0) return '0'
  let exponente = Math.floor(Math.log10(Math.abs(v)))
  let mantisa = Number((v / 10 ** exponente).toFixed(decimalesMantisa))
  if (Math.abs(mantisa) >= 10) {
    exponente += 1
    mantisa /= 10
  }
  return `${numero(mantisa, decimalesMantisa)}·10${superindice(exponente)}`
}

/** BER: "< 10⁻¹²" bajo el piso, decimal desde 0.1 y científica en medio. */
export function ber(v: number | null | undefined): string {
  if (!valido(v)) return SIN_DATO
  if (v < PISO_BER) return `<${ESPACIO}10${superindice(-12)}`
  if (v >= 0.1) return numero(v, 2)
  return potenciaDiez(v, 1)
}

const PREFIJOS: [number, string][] = [[1, 'W'], [1e-3, 'mW'], [1e-6, 'µW'], [1e-9, 'nW']]

/** Potencia en W con el prefijo que deja el valor entre 1 y 1000 (0.82 W se queda en W). */
export function potencia(w: number | null | undefined): string {
  if (!valido(w)) return SIN_DATO
  if (w === 0) return `0${ESPACIO}W`
  if (Math.abs(w) >= 0.1) return conUnidad(w, 'W', 2)
  const [escala, unidad] = PREFIJOS.find(([e]) => Math.abs(w) >= e) ?? PREFIJOS[PREFIJOS.length - 1]
  const valor = w / escala
  const decimales = Math.abs(valor) < 10 ? 2 : Math.abs(valor) < 100 ? 1 : 0
  return conUnidad(valor, unidad, decimales)
}

/** Potencia en dBm a partir de vatios. */
export function dbm(w: number | null | undefined): string {
  return valido(w) && w > 0 ? conUnidad(10 * Math.log10(w / 1e-3), 'dBm', 1) : SIN_DATO
}

export function db(v: number | null | undefined, decimales = 1): string {
  return conUnidad(v, 'dB', decimales)
}

export function outage(p: number | null | undefined): string {
  return valido(p) ? numero(p, 3) : SIN_DATO
}

export function intervalo(inf: number | null | undefined, sup: number | null | undefined, decimales = 3): string {
  return valido(inf) && valido(sup) ? `[${numero(inf, decimales)}, ${numero(sup, decimales)}]` : SIN_DATO
}

export function distancia(m: number | null | undefined, decimales = 2): string {
  return conUnidad(m, 'm', decimales)
}

/** Ángulo sin espacio antes del grado: "60°", "0.0°". */
export function angulo(grados: number | null | undefined, decimales = 1): string {
  return valido(grados) ? `${numero(grados, decimales)}°` : SIN_DATO
}

export function temperatura(c: number | null | undefined): string {
  return conUnidad(c, '°C', 0)
}

/** Coeficiente de extinción: "0.20 m⁻¹". */
export function beta(v: number | null | undefined, decimales = 2): string {
  return conUnidad(v, `m${superindice(-1)}`, decimales)
}
