/**
 * Cifras de la frase de cada paso, leídas con las mismas consultas que la página (ya precargadas):
 * el texto coincide siempre con lo que se ve.
 */

import { useQuery } from '@tanstack/react-query'

import { opcionesCurva, opcionesGeometria, opcionesPunto } from '@/explorar/consultas'
import type { Parametros } from '@/explorar/parametros'
import { opcionesPrecalculo, opcionesValidacionMc } from '@/experimentos/resultados'
import { BITS_PRECALCULO, puntosValidacion, veredicto } from '@/metodo/validacion'

import { cruceBer, parametrosPaso, type CifrasPaso, type Paso } from './guion'

export function useCifrasPaso(paso: Paso, base: Parametros | null): CifrasPaso {
  const p = base ? parametrosPaso(paso, base) : null
  const quiere = (d: Paso['datos'][number]) => paso.datos.includes(d)

  const punto = useQuery({ ...opcionesPunto(p), enabled: p !== null && quiere('punto') })
  const curva = useQuery({ ...opcionesCurva(p), enabled: p !== null && quiere('curva') })
  const geometria = useQuery({ ...opcionesGeometria(p), enabled: p !== null && quiere('curva') })
  const e1 = useQuery({ ...opcionesPrecalculo('E1', 'lognormal'), enabled: quiere('e1') })
  const validacion = useQuery({ ...opcionesValidacionMc(BITS_PRECALCULO), enabled: quiere('validacion') })

  const cifras: CifrasPaso = {}
  if (punto.data) {
    const m = punto.data.metricas
    Object.assign(cifras, {
      snrDb: m.snr_db_media,
      umbralDb: punto.data.snr_umbral_db,
      margenDb: punto.data.margen_nominal_db,
      outage: m.outage,
      ber: m.ber_media,
      pB: p?.p_b,
    })
  }
  if (curva.data && p) {
    cifras.distanciaSegura = curva.data.distancia_maxima_segura
    cifras.betaPunto = geometria.data?.beta_nominal_por_m ?? p.beta_por_m
  }
  if (e1.data) cifras.cruceE1 = cruceBer(e1.data.filas)
  if (validacion.data) {
    const v = veredicto(puntosValidacion(validacion.data.filas))
    cifras.validacion = { dentro: v.dentro, total: v.total, correcto: v.correcto }
  }
  return cifras
}
