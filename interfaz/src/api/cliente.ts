/**
 * Cliente tipado de la API local. Los tipos salen de esquema.d.ts, que genera
 * `npm run api:tipos` a partir de los modelos Pydantic de servidor/modelos.py.
 */

import createClient from 'openapi-fetch'

import type { components, paths } from './esquema'

export type Esquemas = components['schemas']
export type Aviso = Esquemas['Aviso']

// Misma URL de origen: en desarrollo Vite reenvía /api al puerto 8000; en la demo FastAPI sirve el front.
export const cliente = createClient<paths>({ baseUrl: '' })

export class ErrorApi extends Error {
  readonly estado: number
  readonly detalle: unknown

  constructor(estado: number, detalle: unknown) {
    super(ErrorApi.mensajeDe(estado, detalle))
    this.name = 'ErrorApi'
    this.estado = estado
    this.detalle = detalle
  }

  /** La API no responde (servidor parado o red local caída). */
  get sinConexion(): boolean {
    return this.estado === 0
  }

  /** Avisos de validación de una configuración inválida (422 con detail.avisos). */
  get avisos(): Aviso[] {
    const detalle = (this.detalle as { detail?: { avisos?: Aviso[] } } | null)?.detail
    return Array.isArray(detalle?.avisos) ? detalle.avisos : []
  }

  private static mensajeDe(estado: number, detalle: unknown): string {
    if (estado === 0) return 'No se puede conectar con la API local.'
    const texto = (detalle as { detail?: unknown } | null)?.detail
    return typeof texto === 'string' ? texto : `La API respondió con el código ${estado}.`
  }
}

interface RespuestaCliente<T> {
  data?: T
  error?: unknown
  response: Response
}

/** Espera una petición del cliente y devuelve sus datos, o lanza ErrorApi. */
export async function datos<T>(peticion: Promise<RespuestaCliente<T>>): Promise<T> {
  let respuesta: RespuestaCliente<T>
  try {
    respuesta = await peticion
  } catch (causa) {
    if (causa instanceof DOMException && causa.name === 'AbortError') throw causa
    throw new ErrorApi(0, causa)
  }
  if (respuesta.error !== undefined || respuesta.data === undefined) {
    // El proxy de Vite responde 502/504 si el servidor Python no está en marcha
    const sinServidor = [502, 503, 504].includes(respuesta.response.status) && !respuesta.response.headers.get('content-type')?.includes('json')
    throw new ErrorApi(sinServidor ? 0 : respuesta.response.status, respuesta.error)
  }
  return respuesta.data
}
