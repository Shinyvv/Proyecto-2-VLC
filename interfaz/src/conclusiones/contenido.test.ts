/**
 * Las recomendaciones transcritas en contenido.ts coinciden con docs/assumptions.md. Para comparar,
 * la notación tipográfica se devuelve a la del documento (β → beta, ≤ → <=, …) y la primera letra
 * del texto, que la interfaz pone en mayúscula, vuelve a minúscula.
 */

import { readFileSync } from 'node:fs'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

import { RECOMENDACIONES } from './contenido'

const DOCS = path.resolve(import.meta.dirname, '../../../docs')
const md = readFileSync(path.join(DOCS, 'assumptions.md'), 'utf-8').replace(/\r\n/g, '\n')

const INVERSO: [string, string][] = [
  ['10⁻³', '10^-3'],
  ['⁻¹', '^-1'],
  ['β', 'beta'],
  ['≤', '<='],
  ['≈', '~'],
]

const aAscii = (texto: string) => INVERSO.reduce((t, [de, a]) => t.split(de).join(a), texto)
const minusculaInicial = (texto: string) => texto.charAt(0).toLowerCase() + texto.slice(1)

function seccion(titulo: string): string {
  const inicio = md.indexOf(`## ${titulo}`)
  expect(inicio, `falta la sección "${titulo}"`).toBeGreaterThanOrEqual(0)
  const resto = md.slice(inicio)
  const fin = resto.indexOf('\n## ', 3)
  return fin < 0 ? resto : resto.slice(0, fin)
}

const lineas = seccion('Recomendaciones para la industria')
  .split('\n')
  .map((l) => /^(\d+)\. \*\*(.+?):\*\* (.*)$/.exec(l))
  .filter((m) => m !== null)
  .map((m) => {
    const [, titulo, experimentos] = /^(.*?)(?: \((E[^)]*)\))?$/.exec(m[2])!
    return { numero: Number(m[1]), titulo, experimentos: experimentos ?? null, texto: m[3] }
  })

describe('recomendaciones (docs/assumptions.md)', () => {
  it('son cinco, en el mismo orden y con los mismos títulos', () => {
    expect(RECOMENDACIONES).toHaveLength(5)
    expect(RECOMENDACIONES.map((r) => [r.numero, r.titulo])).toEqual(lineas.map((l) => [l.numero, l.titulo]))
  })

  it('citan los mismos experimentos', () => {
    expect(RECOMENDACIONES.map((r) => r.experimentos)).toEqual(lineas.map((l) => l.experimentos))
  })

  it('y tienen el mismo texto', () => {
    RECOMENDACIONES.forEach((r, i) => expect(aAscii(minusculaInicial(r.texto)), r.titulo).toBe(lineas[i].texto))
  })
})
