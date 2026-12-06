/**
 * Cifras de Conclusiones a partir de los puntos calculados en vivo: qué comparten A y B frente a
 * E0, qué los distingue y la frase con el dato que respalda cada recomendación.
 * Funciones puras: las prueba conclusiones.test.ts.
 */

import type { Esquemas } from '@/api/cliente'
import { ETIQUETAS, textoValor, type CampoParametro, type Parametros } from '@/explorar/parametros'
import * as formato from '@/lib/formato'
import type { Estado } from '@/tema/tokens'

import type { Recomendacion } from './contenido'

type RespuestaPunto = Esquemas['RespuestaPunto']
type DistanciaSegura = Esquemas['DistanciaSegura']

// --- Estados A y B ------------------------------------------------------------------------------

/** Orden de lectura de los campos en los rótulos (la distancia y el polvo primero). */
const ORDEN: CampoParametro[] = [
  'distancia_m', 'beta_por_m', 'modelo_polvo', 'sigma_ln', 'beta_max_por_m', 'p_b', 'fov_grados', 't_a_c', 'p_t_w',
  'i_bg_ma', 'realizaciones', 'semilla',
]

export function textoCampo(campo: CampoParametro, valor: Parametros[CampoParametro]): string {
  switch (campo) {
    case 'modelo_polvo':
      return `polvo ${String(valor).toLowerCase()}`
    case 'distancia_m':
      return `d = ${formato.distancia(valor as number, 1)}`
    case 'beta_por_m':
      return `β = ${formato.beta(valor as number, 2)}`
    case 'fov_grados':
      return `FOV ${formato.angulo(valor as number, 0)}`
    case 'p_t_w':
      return `P_t = ${formato.conUnidad(valor as number, 'W', 0)}`
    default:
      return `${ETIQUETAS[campo]} = ${textoValor(campo, valor)}`
  }
}

export interface EstadosDescritos {
  /** Cambios sobre la base que comparten A y B. */
  comun: string[]
  a: string[]
  b: string[]
}

export function describirEstados(base: Parametros, a: Parametros, b: Parametros): EstadosDescritos {
  const comunes = ORDEN.filter((c) => a[c] === b[c] && a[c] !== base[c])
  const distintos = ORDEN.filter((c) => a[c] !== b[c])
  return {
    comun: comunes.map((c) => textoCampo(c, a[c])),
    a: distintos.map((c) => textoCampo(c, a[c])),
    b: distintos.map((c) => textoCampo(c, b[c])),
  }
}

/** Estados A y B completos: la base con los cambios de la recomendación. */
export function estadosDe(r: Recomendacion, base: Parametros): { a: Parametros; b: Parametros } {
  return { a: { ...base, ...r.a }, b: { ...base, ...r.b } }
}

// --- Cifras de un punto -------------------------------------------------------------------------

export interface CifrasPunto {
  snr: number | null
  ber: number | null
  outage: number | null
  outageIc: [number | null, number | null]
  margen: number | null
  fueraFov: boolean
  estado: Estado
}

export function cifrasDe(r: RespuestaPunto): CifrasPunto {
  const m = r.metricas
  return {
    snr: m.snr_db_media ?? null,
    ber: m.ber_media ?? null,
    outage: m.outage ?? null,
    outageIc: [m.outage_ic_inf ?? null, m.outage_ic_sup ?? null],
    margen: r.margen_nominal_db,
    fueraFov: r.perdidas.fuera_fov,
    estado: r.estado.enlace,
  }
}

// --- Frase con el dato --------------------------------------------------------------------------

export interface Extras {
  segura?: DistanciaSegura
  puntos?: CifrasPunto[]
}

const o = (v: number | null) => formato.outage(v)
const iguales = (x: number | null, y: number | null) => x !== null && y !== null && Math.abs(x - y) < 0.0005
const diferenciaDb = (x: number | null, y: number | null) => (x !== null && y !== null ? formato.db(x - y) : formato.SIN_DATO)

/**
 * El dato que respalda la recomendación, en una frase corta: lo que la tabla A/B no dice ya
 * (el cruce de la BER, cuánto sube el margen, el coste del FOV amplio en el centro).
 */
export function dato(
  r: Recomendacion,
  estados: { a: Parametros; b: Parametros },
  cifras: { a: CifrasPunto; b: CifrasPunto },
  extras: Extras = {},
): string {
  const { a: pa, b: pb } = estados
  const { a, b } = cifras
  switch (r.numero) {
    case 1: {
      const s = extras.segura
      return s?.estado === 'cruce' && s.distancia_m !== null
        ? `La BER cruza 10⁻³ a ${formato.distancia(s.distancia_m, 1)}: con este polvo, ese es el alcance de la luminaria.`
        : `De ${formato.distancia(pa.distancia_m, 1)} a ${formato.distancia(pb.distancia_m, 1)}, el outage pasa de ${o(a.outage)} a ${o(b.outage)}.`
    }
    case 2:
      return iguales(a.outage, b.outage)
        ? `El margen sube ${diferenciaDb(b.margen, a.margen)} y el outage no se mueve: la potencia no arregla el bloqueo.`
        : `El margen sube ${diferenciaDb(b.margen, a.margen)} y el outage pasa de ${o(a.outage)} a ${o(b.outage)}.`
    case 3: {
      const [estrecho, amplio] = extras.puntos ?? []
      if (!estrecho || !amplio || estrecho.snr === null || amplio.snr === null) {
        return `A ${formato.distancia(pa.distancia_m, 1)}, el outage pasa de ${o(a.outage)} a ${o(b.outage)}.`
      }
      return `En el centro (d = 4 m), el FOV de ${formato.angulo(pb.fov_grados, 0)} cuesta ${diferenciaDb(estrecho.snr, amplio.snr)} de SNR (${formato.numero(estrecho.snr, 1)} frente a ${formato.db(amplio.snr)}).`
    }
    case 4:
      return `De ${formato.numero(pa.t_a_c, 0)} a ${formato.temperatura(pb.t_a_c)}, la SNR media baja ${diferenciaDb(a.snr, b.snr)}${
        a.outage !== null && b.outage !== null && b.outage > a.outage + 0.0005
          ? ': cerca de la transición, basta para subir el outage.'
          : ' y el outage apenas cambia.'
      }`
    case 5:
      return `Con solo ${formato.db(a.margen)} de margen nominal, un poco de polvo dispara el outage.`
    default:
      return ''
  }
}
