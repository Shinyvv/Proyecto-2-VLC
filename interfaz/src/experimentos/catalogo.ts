/**
 * Textos de la interfaz para cada experimento: nombre corto, etiquetas de sus casos y lo que
 * barre (para las insignias de configuración). Los datos llegan de la API; aquí solo hay rótulos.
 */

import * as formato from '@/lib/formato'
import { factores, series } from '@/tema/tokens'

import type { Fila, ModoBarrido, ModoVista } from './resultados'

export type ClaveExperimento = 'E1' | 'E2' | 'E3' | 'E4' | 'E5' | 'E6' | 'WIFI'

/** Nombres cortos (tabla 3.6 del prompt), también para el selector de escenario de Explorar. */
export const NOMBRE_CORTO: Record<string, string> = {
  E0: 'Referencia',
  E1: 'Polvo',
  E2: 'Distancia',
  E3: 'Bloqueo',
  E4: 'Temperatura',
  E5: 'Polvo × distancia',
  E6: 'Combinado',
  WIFI: 'Wi-Fi 5 GHz',
}

export function rotuloClave(clave: string): string {
  return clave === 'WIFI' ? 'Wi-Fi' : clave
}

export const TEXTO_MODO: Record<ModoBarrido, string> = { lognormal: 'Lognormal', fijo: 'Fijo' }

export const MODOS_VISTA: { valor: ModoVista; texto: string }[] = [
  { valor: 'lognormal', texto: 'Lognormal' },
  { valor: 'fijo', texto: 'Fijo' },
  { valor: 'ambos', texto: 'Comparar ambos' },
]

export function modosDe(vista: ModoVista): ModoBarrido[] {
  return vista === 'ambos' ? ['lognormal', 'fijo'] : [vista]
}

/** Casos de E4 (columna `caso`): el mismo barrido de T_a en dos puntos de partida. */
export const CASOS_E4: Record<string, { nombre: string; color: string }> = {
  referencia: { nombre: 'Referencia (d = 4 m, β = 0, FOV 60°)', color: series['chart-1'] },
  transicion: { nombre: 'Cerca de la transición (d = 6 m, β = 0.2 m⁻¹, FOV 90°)', color: series['chart-2'] },
}

/** Casos del desglose E6 (claves estables de la API), con el color de su factor. */
export const CASOS_E6: { clave: string; nombre: string; corto: string; color: string }[] = [
  { clave: 'referencia', nombre: 'Referencia (d = 4 m, FOV 90°)', corto: 'Referencia', color: factores.geometria },
  { clave: 'solo_polvo', nombre: 'Solo polvo (β = 0.15 m⁻¹, lognormal)', corto: 'Solo polvo', color: factores.polvo },
  { clave: 'solo_bloqueo', nombre: 'Solo bloqueo (p_b = 0.10)', corto: 'Solo bloqueo', color: factores.bloqueo },
  { clave: 'solo_temperatura', nombre: 'Solo temperatura (T_a = 65 °C)', corto: 'Solo temperatura', color: factores.temperatura },
  { clave: 'combinado', nombre: 'Combinado (los tres a la vez)', corto: 'Combinado', color: factores.combinado },
]

/** Casos de la comparación con Wi-Fi (columna `caso`). */
export const CASOS_WIFI: Record<string, string> = {
  limpio: 'VLC, aire limpio',
  polvo: 'VLC, polvo β = 0.2 m⁻¹ (fijo)',
}

// --- Insignias de configuración -------------------------------------------------------------------

type CampoConfig = 'distancia' | 'polvo' | 'fov' | 'temperatura' | 'bloqueo'

/** Las insignias de la API vienen en un orden fijo: d, polvo, FOV, T_a, p_b (app/core/data.py). */
function campoDe(insignia: string): CampoConfig | null {
  if (insignia.startsWith('d ')) return 'distancia'
  if (insignia.startsWith('β')) return 'polvo'
  if (insignia.startsWith('FOV')) return 'fov'
  if (insignia.endsWith('°C')) return 'temperatura'
  if (insignia.startsWith('p_b')) return 'bloqueo'
  return null
}

function rango(filas: Fila[], valor: (f: Fila) => number | null | undefined) {
  const valores = [...new Set(filas.map(valor).filter((v): v is number => v !== null && v !== undefined))].sort((a, b) => a - b)
  return { min: valores[0] ?? 0, max: valores[valores.length - 1] ?? 0, n: valores.length, valores }
}

const lista = (valores: string[]) => (valores.length > 1 ? `${valores.slice(0, -1).join(', ')} y ${valores[valores.length - 1]}` : (valores[0] ?? ''))

/** Lo que barre cada experimento, leído de sus filas, y qué insignias de la base deja de mostrar. */
export function barridoDe(clave: string, filas: Fila[]): { quitar: CampoConfig[]; insignias: string[] } {
  switch (clave) {
    case 'E1': {
      const b = rango(filas, (f) => f.beta_por_m)
      return { quitar: ['polvo'], insignias: [`β ${formato.numero(b.min, 0)} a ${formato.numero(b.max, 2)} m⁻¹ · ${b.n} puntos`] }
    }
    case 'E2': {
      const d = rango(filas, (f) => f.distancia_m)
      const b = rango(filas, (f) => f.beta_por_m)
      return {
        quitar: ['distancia', 'polvo'],
        insignias: [`d ${formato.numero(d.min, 0)} a ${formato.numero(d.max, 0)} m · ${d.n} puntos`, `β ${lista(b.valores.map((v) => formato.numero(v, 1)))} m⁻¹`],
      }
    }
    case 'E3': {
      const p = rango(filas, (f) => f.p_b)
      return { quitar: ['bloqueo'], insignias: [`p_b ${formato.numero(p.min, 0)} a ${formato.numero(p.max, 2)} · ${p.n} puntos`] }
    }
    case 'E4': {
      const t = rango(filas, (f) => f.t_a_c)
      return {
        quitar: ['distancia', 'polvo', 'fov', 'temperatura'],
        insignias: [`T_a ${formato.numero(t.min, 0)} a ${formato.numero(t.max, 0)} °C · ${t.n} puntos`, '2 casos de partida'],
      }
    }
    case 'E5': {
      const b = rango(filas, (f) => f.beta_por_m)
      const d = rango(filas, (f) => f.distancia_m)
      return {
        quitar: ['distancia', 'polvo'],
        insignias: [`β ${formato.numero(b.min, 0)} a ${formato.numero(b.max, 1)} m⁻¹ × d ${formato.numero(d.min, 1)} a ${formato.numero(d.max, 0)} m · ${b.n * d.n} puntos`],
      }
    }
    case 'E6':
      return { quitar: ['distancia', 'polvo', 'temperatura', 'bloqueo'], insignias: ['d 6 m (referencia a 4 m)', '5 casos: cada factor solo y combinados'] }
    case 'WIFI': {
      const d = rango(filas, (f) => f.distancia_m)
      return {
        quitar: ['distancia', 'polvo'],
        insignias: [`d ${formato.numero(d.min, 0)} a ${formato.numero(d.max, 0)} m · ${d.n} puntos`, 'VLC: β 0 y 0.2 m⁻¹ (fijo)', 'Wi-Fi 5 GHz, BPSK 1 Mb/s'],
      }
    }
    default:
      return { quitar: [], insignias: [] }
  }
}

export function insigniasExperimento(clave: string, configuracion: string[], filas: Fila[], modo: ModoVista | null): string[] {
  const { quitar, insignias } = barridoDe(clave, filas)
  const base = configuracion.filter((c) => {
    const campo = campoDe(c)
    return campo === null || !quitar.includes(campo)
  })
  const textoModo = modo === null ? [] : [modo === 'ambos' ? 'polvo lognormal y fijo' : `polvo ${modo}`]
  return [...base, ...insignias, ...textoModo]
}
