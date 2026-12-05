/**
 * Lo transcrito en contenido.ts coincide con docs/assumptions.md y docs/references.md.
 * Para comparar, la notación tipográfica se devuelve a la de los documentos (β → beta, · → *, …)
 * y las etiquetas en negrita **[S]** de los documentos se leen como [S].
 */

import { readFileSync } from 'node:fs'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

import { LIMITACIONES, REFERENCIAS, SUPUESTOS, type Etiqueta } from './contenido'

const DOCS = path.resolve(import.meta.dirname, '../../../docs')
const leer = (nombre: string) => readFileSync(path.join(DOCS, nombre), 'utf-8').replace(/\r\n/g, '\n')

/** Notación tipográfica de la interfaz frente a la ASCII de los documentos. */
const INVERSO: [string, string][] = [
  ['10⁻³', '1e-3'],
  ['⁻¹', '^-1'],
  ['²', '^2'],
  ['√SNR', 'sqrt(SNR)'],
  ['β', 'beta'],
  ['σ', 'sigma'],
  ['·', '*'],
  ['−', '-'],
  ['≤', '<='],
]

const aAscii = (texto: string) => INVERSO.reduce((t, [de, a]) => t.split(de).join(a), texto)
const sinNegritaEnEtiquetas = (texto: string) => texto.replace(/\*\*\[([BSD])\]\*\*/g, '[$1]')

function seccion(md: string, titulo: string): string {
  const inicio = md.indexOf(`## ${titulo}`)
  expect(inicio, `falta la sección "${titulo}"`).toBeGreaterThanOrEqual(0)
  const resto = md.slice(inicio + titulo.length + 3)
  const fin = resto.indexOf('\n## ')
  return fin < 0 ? resto : resto.slice(0, fin)
}

/** "[B]+[S]" o "[B cualitativo, S cuantitativo]" como lista de etiquetas. */
function etiquetasDe(texto: string): Etiqueta[] {
  return texto
    .replace(/^\[|\]$/g, '')
    .split(/\]\+\[|,\s*/)
    .map((parte) => {
      const [tipo, ...matiz] = parte.trim().split(/\s+/)
      return matiz.length ? { tipo: tipo as Etiqueta['tipo'], matiz: matiz.join(' ') } : { tipo: tipo as Etiqueta['tipo'] }
    })
}

describe('supuestos (docs/assumptions.md)', () => {
  const md = leer('assumptions.md')
  const lineas = seccion(md, 'Supuestos del escenario y canal')
    .split('\n')
    .filter((l) => l.startsWith('- **'))
    .map((l) => /^- \*\*(.+?) (\[.+?\]):\*\* (.*)$/.exec(l))

  it('tiene los mismos supuestos, en el mismo orden', () => {
    expect(lineas.every((m) => m !== null)).toBe(true)
    expect(SUPUESTOS.map((s) => s.titulo)).toEqual(lineas.map((m) => m![1]))
  })

  it('con las mismas etiquetas', () => {
    expect(SUPUESTOS.map((s) => s.etiquetas)).toEqual(lineas.map((m) => etiquetasDe(m![2])))
  })

  it('y el mismo texto', () => {
    SUPUESTOS.forEach((s, i) => expect(aAscii(s.texto), s.titulo).toBe(sinNegritaEnEtiquetas(lineas[i]![3])))
  })
})

describe('limitaciones (docs/assumptions.md)', () => {
  const md = leer('assumptions.md')
  const lineas = seccion(md, 'Limitaciones declaradas')
    .split('\n')
    .map((l) => /^\d+\. \*\*(.+?):\*\* (.*)$/.exec(l))
    .filter((m) => m !== null)

  it('son seis, con los mismos títulos y textos', () => {
    expect(LIMITACIONES).toHaveLength(6)
    expect(LIMITACIONES.map((l) => l.titulo)).toEqual(lineas.map((m) => m[1]))
    LIMITACIONES.forEach((l, i) => expect(aAscii(l.texto), l.titulo).toBe(sinNegritaEnEtiquetas(lineas[i][2])))
  })
})

describe('referencias (docs/references.md)', () => {
  const filas = leer('references.md')
    .split('\n')
    .filter((l) => /^\| R\d+ \|/.test(l))
    .map((l) => l.split(' | ').map((c) => c.replace(/^\| | \|$/g, '').trim()))

  it('son R1 a R16, en orden', () => {
    expect(REFERENCIAS.map((r) => r.id)).toEqual(filas.map((f) => f[0]))
    expect(REFERENCIAS.map((r) => r.id)).toEqual(Array.from({ length: 16 }, (_, i) => `R${i + 1}`))
  })

  it('con los mismos autores, título y fuente', () => {
    REFERENCIAS.forEach((r, i) => {
      const partes = [r.autores, r.titulo === null ? null : `*${r.titulo}*`, r.fuente].filter((p) => p !== null)
      expect(partes.join(', '), r.id).toBe(filas[i][1])
    })
  })

  it('con el mismo enlace y el mismo uso', () => {
    REFERENCIAS.forEach((r, i) => {
      expect(r.enlace ?? '—', r.id).toBe(filas[i][2])
      expect(r.uso, r.id).toBe(sinNegritaEnEtiquetas(filas[i][3]))
    })
  })
})
