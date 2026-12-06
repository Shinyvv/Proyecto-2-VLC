/**
 * Estado de Explorar (Zustand) con deshacer y rehacer (zundo).
 * Solo los parámetros entran en el historial; la cámara, las capas y los paneles no.
 * Un arrastre completo (deslizador o receptor en la escena) cuenta como un único paso.
 */

import { temporal } from 'zundo'
import { create } from 'zustand'

import { iguales, type Parametros } from './parametros'

export type Camara = 'perspectiva' | 'lateral' | 'superior'
export type Capa = 'cono' | 'fov' | 'rayo' | 'polvo' | 'obstaculo' | 'etiquetas' | 'rejilla'
export type PestanaResultados = 'enlace' | 'curvas'
export type Detalle = 'perdidas' | 'ruido' | 'snr'

export const CAPAS: { clave: Capa; texto: string }[] = [
  { clave: 'cono', texto: 'Cono del LED' },
  { clave: 'fov', texto: 'FOV del receptor' },
  { clave: 'rayo', texto: 'Rayo directo' },
  { clave: 'polvo', texto: 'Polvo' },
  { clave: 'obstaculo', texto: 'Obstáculo' },
  { clave: 'etiquetas', texto: 'Etiquetas' },
  { clave: 'rejilla', texto: 'Rejilla del suelo' },
]

interface Historial {
  parametros: Parametros | null
}

export interface EstadoExplorar extends Historial {
  /** Escenario cargado: referencia para "Modificado" y "Restablecer". */
  referencia: Parametros | null
  /** Estado fijado como A en Comparar A/B (el actual es B). */
  comparacionA: Parametros | null
  arrastrando: boolean
  camara: Camara
  capas: Record<Capa, boolean>
  betaExtendido: boolean
  izquierdoPlegado: boolean
  derechoPlegado: boolean
  pestana: PestanaResultados
  detalle: Detalle

  cargarEscenario: (p: Parametros) => void
  /** Carga una comparación A/B: `b` es el estado actual, `a` queda fijado y `referencia` es el escenario. */
  cargarComparacion: (referencia: Parametros, a: Parametros, b: Parametros) => void
  cambiar: (parcial: Partial<Parametros>) => void
  iniciarArrastre: () => void
  terminarArrastre: () => void
  restablecer: () => void
  fijarA: () => void
  quitarA: () => void
  ponerCamara: (c: Camara) => void
  alternarCapa: (c: Capa) => void
  ponerBetaExtendido: (v: boolean) => void
  plegarIzquierdo: (v: boolean) => void
  plegarDerecho: (v: boolean) => void
  ponerPestana: (p: PestanaResultados) => void
  ponerDetalle: (d: Detalle) => void
}

const CAPAS_INICIALES: Record<Capa, boolean> = {
  cono: true, fov: true, rayo: true, polvo: true, obstaculo: true, etiquetas: true, rejilla: true,
}

let antesDelArrastre: Parametros | null = null

export const useExplorar = create<EstadoExplorar>()(
  temporal(
    (set, get) => ({
      parametros: null,
      referencia: null,
      comparacionA: null,
      arrastrando: false,
      camara: 'perspectiva',
      capas: CAPAS_INICIALES,
      betaExtendido: false,
      izquierdoPlegado: false,
      derechoPlegado: false,
      pestana: 'enlace',
      detalle: 'perdidas',

      cargarEscenario: (p) => {
        set({ parametros: p, referencia: p, comparacionA: null, betaExtendido: p.beta_por_m > 0.5 })
        useExplorar.temporal.getState().clear() // un escenario nuevo empieza sin historial
      },

      cargarComparacion: (referencia, a, b) => {
        set({ parametros: b, referencia, comparacionA: a, betaExtendido: Math.max(a.beta_por_m, b.beta_por_m) > 0.5 })
        useExplorar.temporal.getState().clear()
      },

      cambiar: (parcial) => {
        const actual = get().parametros
        if (!actual) return
        const nuevo = { ...actual, ...parcial }
        if (!iguales(actual, nuevo)) set({ parametros: nuevo })
      },

      iniciarArrastre: () => {
        if (get().arrastrando) return
        antesDelArrastre = get().parametros
        useExplorar.temporal.getState().pause()
        set({ arrastrando: true })
      },

      terminarArrastre: () => {
        if (!get().arrastrando) return
        const final = get().parametros
        const historial = useExplorar.temporal.getState()
        // Se vuelve al estado previo sin registrarlo y se aplica el final ya registrando: un solo paso
        set({ arrastrando: false, parametros: antesDelArrastre })
        historial.resume()
        set({ parametros: final })
        antesDelArrastre = null
      },

      restablecer: () => {
        const { referencia } = get()
        if (referencia) set({ parametros: referencia })
      },

      fijarA: () => set({ comparacionA: get().parametros }),
      quitarA: () => set({ comparacionA: null }),
      ponerCamara: (camara) => set({ camara }),
      alternarCapa: (c) => set({ capas: { ...get().capas, [c]: !get().capas[c] } }),
      ponerBetaExtendido: (betaExtendido) => set({ betaExtendido }),
      plegarIzquierdo: (izquierdoPlegado) => set({ izquierdoPlegado }),
      plegarDerecho: (derechoPlegado) => set({ derechoPlegado }),
      ponerPestana: (pestana) => set({ pestana }),
      ponerDetalle: (detalle) => set({ detalle }),
    }),
    {
      partialize: (s): Historial => ({ parametros: s.parametros }),
      equality: (a, b) => iguales(a.parametros, b.parametros),
      limit: 100,
    },
  ),
)

export const deshacer = () => useExplorar.temporal.getState().undo()
export const rehacer = () => useExplorar.temporal.getState().redo()
