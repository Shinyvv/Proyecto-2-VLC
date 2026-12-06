import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { beforeEach, describe, expect, it } from 'vitest'

import { SECCIONES } from '@/componentes/marco/secciones'
import { useExplorar } from '@/explorar/almacen'
import { RANGOS, type Parametros } from '@/explorar/parametros'
import { useResultados } from '@/experimentos/resultados'
import * as formato from '@/lib/formato'
import { useMetodo } from '@/metodo/estado'
import { useRegion } from '@/region/estado'

import { aplicarPaso, empezar, terminar } from './almacen'
import { usePresentacion } from './estado'
import { cambiosDeVista, cruceBer, PASOS, parametrosPaso, TOTAL_PASOS, type CifrasPaso } from './guion'

const E0: Parametros = {
  escenario: 'E0', modelo_polvo: 'fijo', beta_por_m: 0, sigma_ln: 0.35, beta_max_por_m: 1.5, p_b: 0,
  t_a_c: 25, fov_grados: 60, distancia_m: 4, p_t_w: 1, i_bg_ma: 1, realizaciones: 1000, semilla: 42,
}

/** El formato separa número y unidad con un espacio fino; aquí se compara con espacios normales. */
const normal = (texto: string | null) => texto?.split(formato.ESPACIO).join(' ') ?? null
const paso = (titulo: string) => PASOS.find((p) => p.titulo === titulo)!
const frase = (titulo: string, c: CifrasPaso) => normal(paso(titulo).frase(c))

describe('guion del recorrido', () => {
  it('tiene siete pasos, tres de ellos con A y B, en orden', () => {
    expect(PASOS).toHaveLength(10)
    expect(PASOS.map((p) => [p.numero, p.sub?.[0] ?? null])).toEqual([
      [1, null], [2, null], [3, 1], [3, 2], [4, null], [5, 1], [5, 2], [6, 1], [6, 2], [7, null],
    ])
    expect(Math.max(...PASOS.map((p) => p.numero))).toBe(TOTAL_PASOS)
    PASOS.filter((p) => p.sub).forEach((p) => expect(p.sub![1]).toBe(2))
  })

  it('cada paso abre una sección de la navegación (o un experimento)', () => {
    const secciones = SECCIONES.map((s) => s.ruta)
    for (const p of PASOS) {
      const base = p.ruta.startsWith('/experimentos/') ? '/experimentos' : p.ruta
      expect(secciones, p.titulo).toContain(base)
    }
  })

  it('pide como mucho cuatro cambios de vista', () => {
    expect(cambiosDeVista(PASOS)).toBeLessThanOrEqual(4)
  })

  it('los parámetros de cada paso caben en los controles de Explorar', () => {
    for (const p of PASOS) {
      const q = parametrosPaso(p, E0)
      if (!q) continue
      for (const [campo, valor] of Object.entries(q)) {
        const rango = RANGOS[campo as keyof typeof RANGOS]
        if (rango && typeof valor === 'number') {
          expect(valor, `${p.titulo}: ${campo}`).toBeGreaterThanOrEqual(rango.min)
          expect(valor, `${p.titulo}: ${campo}`).toBeLessThanOrEqual(rango.max)
        }
      }
    }
  })

  it('3A y 3B solo difieren en el modo de polvo', () => {
    const a = parametrosPaso(paso('Polvo lognormal'), E0)!
    const b = parametrosPaso(paso('Polvo fijo'), E0)!
    expect({ ...a, modelo_polvo: 'fijo' }).toEqual(b)
    expect(a).toMatchObject({ beta_por_m: 0.2, sigma_ln: 0.35, distancia_m: 7, modelo_polvo: 'lognormal' })
  })

  it('todo lo que se resalta está marcado en algún componente', () => {
    const fuentes: string[] = []
    const recorrer = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const ruta = path.join(dir, e.name)
        if (e.isDirectory()) recorrer(ruta)
        else if (e.name.endsWith('.tsx')) fuentes.push(readFileSync(ruta, 'utf-8'))
      }
    }
    recorrer(path.resolve(import.meta.dirname, '..'))
    const texto = fuentes.join('\n')
    for (const clave of PASOS.flatMap((p) => p.resaltado)) {
      const prefijo = clave.slice(0, clave.lastIndexOf('-') + 1)
      const marcada = texto.includes(`"${clave}"`) || (prefijo !== '' && texto.includes(`\`${prefijo}\${`))
      expect(marcada, clave).toBe(true)
    }
  })
})

describe('frases con las cifras del motor', () => {
  it('rellenan los pasos de Explorar', () => {
    expect(frase('Enlace limpio', { snrDb: 43.19, margenDb: 33.39, umbralDb: 9.8 })).toBe(
      'Todo cumple: SNR de 43.2 dB, 33.4 dB por encima del umbral de 9.8 dB.',
    )
    expect(frase('Polvo lognormal', { outage: 0.273, ber: 1.04e-2 })).toBe(
      'Con polvo que fluctúa, el enlace se cae el 27 % del tiempo (BER 1.0·10⁻²).',
    )
    expect(frase('Polvo fijo', { outage: 0, ber: 7.24e-5 })).toBe(
      'Con el mismo polvo medio pero fijo: outage 0 y BER 7.2·10⁻⁵. Son las fluctuaciones las que cortan el enlace.',
    )
    expect(frase('Bloqueo', { outage: 0.18, ber: 0.09 })).toBe(
      'Outage 0.18, cercano a p_b. La BER (0.09) es la mitad de p_b por construcción: para el bloqueo, mira el outage.',
    )
  })

  it('rellenan E1, la región y la validación', () => {
    expect(frase('Barrido E1', { cruceE1: { distancia_m: 9, beta_por_m: 0.01752 } })).toBe(
      'A 9 m, la BER cruza 10⁻³ con muy poco polvo (β ≈ 0.018 m⁻¹).',
    )
    expect(frase('Región operativa', { distanciaSegura: { distancia_m: 5.87, estado: 'cruce' }, betaPunto: 0.2 })).toBe(
      'La frontera blanca separa dónde funciona el enlace. Con β = 0.2 m⁻¹, la distancia máxima segura es 5.9 m.',
    )
    expect(frase('Validación', { validacion: { dentro: 7, total: 7, correcto: true } })).toBe(
      '7 de 7 puntos Monte Carlo caen dentro del intervalo: el detector está bien implementado.',
    )
    expect(frase('Validación', { validacion: { dentro: 5, total: 7, correcto: false } })).toBe(
      '5 de 7 puntos Monte Carlo caen dentro del intervalo.',
    )
  })

  it('sin datos todavía, no dan frase (la barra muestra un esqueleto)', () => {
    for (const titulo of ['Enlace limpio', 'Polvo lognormal', 'Bloqueo', 'Barrido E1', 'Región operativa', 'Validación']) {
      expect(frase(titulo, {}), titulo).toBeNull()
    }
  })
})

describe('cruce de la BER en el barrido E1', () => {
  const fila = (beta: number, ber: number) => ({ distancia_m: 9, beta_por_m: beta, ber_media: ber })

  it('interpola en log₁₀ BER entre los dos puntos que rodean 10⁻³', () => {
    const c = cruceBer([fila(0.02, 1.354e-3), fila(0, 1.24e-4), fila(0.0175, 9.973e-4)])
    expect(c?.distancia_m).toBe(9)
    expect(c?.beta_por_m).toBeCloseTo(0.01752, 4)
  })

  it('es nulo si la BER no cruza dentro del barrido', () => {
    expect(cruceBer([fila(0, 1e-5), fila(0.1, 1e-4)])).toBeNull()
  })
})

describe('entrar y salir del recorrido', () => {
  beforeEach(() => {
    terminar()
    useExplorar.getState().cargarEscenario(E0)
  })

  it('al salir repone Explorar con su historial, Región, Método, las selecciones y la ruta', () => {
    const explorar = useExplorar.getState()
    explorar.cambiar({ distancia_m: 5 })
    explorar.ponerCamara('superior')
    explorar.alternarCapa('rejilla')
    useRegion.setState({ fuente: 'mi', vista: '3d', modo: 'fijo', realizaciones: 500 })
    useMetodo.setState({ pestana: 'supuestos', bits: 100_000, semilla: 7 })
    useResultados.setState({ selecciones: { E1: { modo: 'ambos', realizaciones: 300 } } })
    const antes = useExplorar.getState()
    const pasados = useExplorar.temporal.getState().pastStates.length
    expect(pasados).toBe(1)

    empezar('/explorar?x=1')
    expect(usePresentacion.getState().fase).toBe('preparando')
    usePresentacion.setState({ fase: 'activo', base: E0 })
    for (const p of PASOS) aplicarPaso(p, E0)
    // Los pasos no se apilan en el historial
    expect(useExplorar.temporal.getState().pastStates.length).toBe(pasados)
    expect(useRegion.getState()).toMatchObject({ fuente: 'e5', vista: '2d', modo: 'lognormal' })
    expect(useMetodo.getState()).toMatchObject({ pestana: 'validacion', bits: 1_000_000, semilla: 42 })

    expect(terminar()).toBe('/explorar?x=1')
    const despues = useExplorar.getState()
    expect(despues.parametros).toEqual(antes.parametros)
    expect(despues.camara).toBe('superior')
    expect(despues.capas.rejilla).toBe(false)
    expect(useRegion.getState()).toMatchObject({ fuente: 'mi', vista: '3d', modo: 'fijo', realizaciones: 500 })
    expect(useMetodo.getState()).toMatchObject({ pestana: 'supuestos', bits: 100_000, semilla: 7 })
    expect(useResultados.getState().selecciones).toEqual({ E1: { modo: 'ambos', realizaciones: 300 } })
    expect(usePresentacion.getState().fase).toBe('inactivo')

    // El historial vuelve a registrar y deshacer sigue donde estaba
    useExplorar.temporal.getState().undo()
    expect(useExplorar.getState().parametros?.distancia_m).toBe(4)
  })

  it('cada paso de Explorar pone su cámara, sus capas y el panel de Enlace', () => {
    useExplorar.setState({ pestana: 'curvas', derechoPlegado: true })
    empezar('/')
    aplicarPaso(paso('Bloqueo'), E0)
    const e = useExplorar.getState()
    expect(e.parametros).toMatchObject({ p_b: 0.2, distancia_m: 4 })
    expect(e.camara).toBe('perspectiva')
    expect(e.capas).toMatchObject({ obstaculo: true, polvo: false, cono: true })
    expect(e).toMatchObject({ pestana: 'enlace', derechoPlegado: false, comparacionA: null })
    terminar()
  })
})
