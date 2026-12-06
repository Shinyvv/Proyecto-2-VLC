import { beforeEach, describe, expect, it } from 'vitest'

import { deshacer, rehacer, useExplorar } from './almacen'
import { diferencia } from './comparacion'
import {
  alPaso, betaDePosicion, cambios, D_MAX_M, distanciaDe, iguales, posicionBeta, type Parametros,
} from './parametros'

const E0: Parametros = {
  escenario: 'E0', modelo_polvo: 'fijo', beta_por_m: 0, sigma_ln: 0.35, beta_max_por_m: 1.5, p_b: 0,
  t_a_c: 25, fov_grados: 60, distancia_m: 4, p_t_w: 1, i_bg_ma: 1, realizaciones: 1000, semilla: 42,
}

const estado = () => useExplorar.getState()
const pasados = () => useExplorar.temporal.getState().pastStates.length

describe('parámetros', () => {
  it('redondea al paso del control', () => {
    expect(alPaso(0.1 + 0.2, 0.01)).toBe(0.3)
    expect(alPaso(4.0249, 0.05)).toBe(4)
    expect(alPaso(0.0124, 0.005)).toBe(0.01)
  })

  it('escala de raíz cuadrada de β: la mitad del recorrido es 0.125 m⁻¹', () => {
    expect(betaDePosicion(0.5, 0.5)).toBe(0.125)
    expect(betaDePosicion(1, 0.5)).toBe(0.5)
    expect(posicionBeta(0.125, 0.5)).toBeCloseTo(0.5, 12)
    expect(betaDePosicion(posicionBeta(0.2, 0.5), 0.5)).toBe(0.2)
    expect(posicionBeta(2, 0.5)).toBe(1) // fuera de rango: se acota
  })

  it('distancia desde el desplazamiento', () => {
    expect(distanciaDe(0)).toBe(4)
    expect(distanciaDe(3)).toBe(5)
    expect(distanciaDe(25)).toBe(D_MAX_M)
  })

  it('lista los cambios respecto del escenario con texto legible', () => {
    const c = cambios(E0, { ...E0, fov_grados: 90, modelo_polvo: 'lognormal', beta_por_m: 0.2 })
    expect(c.map((x) => x.campo)).toEqual(['modelo_polvo', 'beta_por_m', 'fov_grados'])
    expect(c[0]).toMatchObject({ antes: 'Fijo', ahora: 'Lognormal' })
    expect(c[2]).toMatchObject({ antes: '60°', ahora: '90°' })
    expect(iguales(E0, { ...E0 })).toBe(true)
    expect(iguales(E0, { ...E0, escenario: 'E6' })).toBe(false)
  })
})

describe('almacén de Explorar: deshacer, rehacer y arrastres', () => {
  beforeEach(() => estado().cargarEscenario(E0))

  it('cargar un escenario deja el historial vacío y sin cambios', () => {
    expect(pasados()).toBe(0)
    expect(iguales(estado().parametros, estado().referencia)).toBe(true)
  })

  it('cada cambio es un paso que se deshace y se rehace', () => {
    estado().cambiar({ p_b: 0.2 })
    estado().cambiar({ t_a_c: 40 })
    expect(pasados()).toBe(2)
    deshacer()
    expect(estado().parametros).toMatchObject({ p_b: 0.2, t_a_c: 25 })
    deshacer()
    expect(iguales(estado().parametros, E0)).toBe(true)
    rehacer()
    expect(estado().parametros?.p_b).toBe(0.2)
  })

  it('un cambio que no cambia nada no entra en el historial', () => {
    estado().cambiar({ p_b: 0 })
    expect(pasados()).toBe(0)
  })

  it('un arrastre entero es un único paso', () => {
    estado().iniciarArrastre()
    for (const d of [4.5, 5, 5.5, 6]) estado().cambiar({ distancia_m: d })
    expect(pasados()).toBe(0)
    estado().terminarArrastre()
    expect(pasados()).toBe(1)
    expect(estado().parametros?.distancia_m).toBe(6)
    deshacer()
    expect(estado().parametros?.distancia_m).toBe(4)
  })

  it('un arrastre que vuelve al punto de partida no deja paso', () => {
    estado().iniciarArrastre()
    estado().cambiar({ distancia_m: 7 })
    estado().cambiar({ distancia_m: 4 })
    estado().terminarArrastre()
    expect(pasados()).toBe(0)
  })

  it('restablecer vuelve al escenario y se puede deshacer', () => {
    estado().cambiar({ beta_por_m: 0.2 })
    estado().restablecer()
    expect(iguales(estado().parametros, E0)).toBe(true)
    deshacer()
    expect(estado().parametros?.beta_por_m).toBe(0.2)
  })

  it('fijar A guarda una copia que no cambia con B', () => {
    estado().fijarA()
    estado().cambiar({ p_b: 0.3 })
    expect(estado().comparacionA?.p_b).toBe(0)
    estado().cargarEscenario({ ...E0, escenario: 'E6' })
    expect(estado().comparacionA).toBeNull()
  })

  it('la cámara y las capas no entran en el historial', () => {
    estado().ponerCamara('lateral')
    estado().alternarCapa('polvo')
    expect(pasados()).toBe(0)
  })

  it('cargar una comparación A/B (Conclusiones): B actual, A fijado, el escenario de referencia y sin historial', () => {
    estado().cambiar({ p_b: 0.3 })
    const a = { ...E0, p_b: 0.2 }
    const b = { ...E0, p_b: 0.2, p_t_w: 5 }
    estado().cargarComparacion(E0, a, b)
    expect(estado().parametros).toEqual(b)
    expect(estado().comparacionA).toEqual(a)
    expect(estado().referencia).toEqual(E0)
    expect(pasados()).toBe(0)
    // "Modificado" lista lo que B cambia respecto del escenario; "Restablecer" vuelve a él
    expect(cambios(E0, estado().parametros!).map((c) => c.campo)).toEqual(['p_b', 'p_t_w'])
    estado().restablecer()
    expect(estado().parametros).toEqual(E0)
  })
})

describe('Comparar A/B', () => {
  it('valora según el sentido de la métrica', () => {
    expect(diferencia(0.27, 0, 'menor_es_mejor')).toEqual({ direccion: 'baja', valoracion: 'mejor' })
    expect(diferencia(43.2, 39.5, 'mayor_es_mejor')).toEqual({ direccion: 'baja', valoracion: 'peor' })
    expect(diferencia(1e-12, 5e-13, 'menor_es_mejor', { logaritmica: true })?.valoracion).toBe('igual')
    expect(diferencia(null, 1, 'mayor_es_mejor')).toBeNull()
  })
})
