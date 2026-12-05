import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { base, estados, factores, series } from './tokens'

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8')

function variable(nombre: string): string | undefined {
  return css.match(new RegExp(`^\\s*--${nombre}:\\s*([^;]+);`, 'm'))?.[1].trim()
}

describe('tokens.ts y index.css coinciden', () => {
  it('base', () => {
    expect(variable('background')).toBe(base.background)
    expect(variable('foreground')).toBe(base.foreground)
    expect(variable('popover')).toBe(base.popover)
    expect(variable('muted-foreground')).toBe(base.mutedForeground)
    expect(variable('texto-tenue')).toBe(base.textoTenue)
    expect(variable('lienzo')).toBe(base.lienzo)
  })

  it('series', () => {
    for (const [nombre, valor] of Object.entries(series)) expect(variable(nombre)).toBe(valor)
  })

  it('estados', () => {
    expect(variable('cumple')).toBe(estados.cumple)
    expect(variable('atencion')).toBe(estados.atencion)
    expect(variable('no-cumple')).toBe(estados.no_cumple)
  })

  it('factores', () => {
    for (const [nombre, valor] of Object.entries(factores)) expect(variable(`factor-${nombre}`)).toBe(valor)
  })
})
