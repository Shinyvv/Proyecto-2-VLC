/** Descargas locales: CSV y YAML desde la API, y PNG de un gráfico con html-to-image (P4). */

import { toPng } from 'html-to-image'

import { base } from '@/tema/tokens'

export function guardarBlob(blob: Blob, nombre: string): void {
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  enlace.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** POST con cuerpo JSON y descarga de la respuesta tal cual (CSV con BOM o YAML). */
export async function descargarDesdeApi(ruta: string, cuerpo: unknown, nombre: string): Promise<void> {
  const respuesta = await fetch(ruta, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  })
  if (!respuesta.ok) throw new Error(`La API respondió con el código ${respuesta.status}.`)
  guardarBlob(await respuesta.blob(), nombre)
}

/** GET de un CSV ya preparado por la API (precalculado o resultado de un trabajo). */
export async function descargarArchivo(ruta: string, nombre: string): Promise<void> {
  const respuesta = await fetch(ruta)
  if (!respuesta.ok) throw new Error(`La API respondió con el código ${respuesta.status}.`)
  guardarBlob(await respuesta.blob(), nombre)
}

/** PNG a resolución x2 con el fondo del tema. Se omiten los elementos marcados con data-sin-png (botones). */
export async function descargarPng(nodo: HTMLElement, nombre: string): Promise<void> {
  const url = await toPng(nodo, {
    pixelRatio: 2,
    backgroundColor: base.background,
    cacheBust: true,
    filter: (n) => !(n instanceof HTMLElement && n.dataset.sinPng !== undefined),
  })
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  enlace.click()
}
