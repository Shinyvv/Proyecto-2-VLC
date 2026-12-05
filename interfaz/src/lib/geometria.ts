/**
 * Geometría determinista del enlace, portada de app/core/geometry.py y vlc.channel.los_gain
 * para que el arrastre del receptor responda al instante sin pedir nada a la API.
 * Solo geometría: la física (ganancias, ruido, BER) sigue en src/vlc.
 * geometria.test.ts la compara con tests/contratos/geometria.json (generado desde Python).
 */

export interface EntradaGeometria {
  tx_m: [number, number, number]
  altura_rx_m: number
  desplazamiento_m: number
  semiangulo_grados: number
  fov_grados: number
}

export interface SalidaGeometria {
  dz_m: number
  distancia_m: number
  phi_grados: number
  psi_grados: number
  dentro_fov: boolean
  dentro_cono: boolean
  radio_huella_m: number
  /** null si FOV = 90° (sin límite). */
  radio_fov_m: number | null
  /** Distancia a la que el LED sale del FOV; null si FOV = 90°. */
  corte_fov_m: number | null
}

/** Mismo umbral que Python: por encima, el FOV se trata como 90° (sin corte). */
const FOV_SIN_LIMITE = 89.999

const radianes = (grados: number) => (grados * Math.PI) / 180
const grados = (rad: number) => (rad * 180) / Math.PI
const recortar = (v: number) => Math.min(1, Math.max(-1, v))

export function geometria(e: EntradaGeometria): SalidaGeometria {
  const [txX, txY, txZ] = e.tx_m
  // Receptor desplazado en x a la altura indicada; normales verticales (LED hacia abajo, PD hacia arriba).
  // Se resta como en Python (rx - tx) para reproducir el mismo redondeo.
  const rx = [txX + e.desplazamiento_m, txY, e.altura_rx_m]
  const vector = [rx[0] - txX, rx[1] - txY, rx[2] - txZ]
  const d = Math.sqrt(vector[0] ** 2 + vector[1] ** 2 + vector[2] ** 2)
  const uz = d === 0 ? vector[2] : vector[2] / d

  const cosPhi = recortar(-uz) // u · (0, 0, -1)
  const cosPsi = recortar(-uz) // (-u) · (0, 0, 1)
  const phi = Math.acos(cosPhi)
  const psi = Math.acos(cosPsi)

  const dz = Math.abs(txZ - e.altura_rx_m)
  const conLimite = e.fov_grados < FOV_SIN_LIMITE

  return {
    dz_m: dz,
    distancia_m: d,
    phi_grados: grados(phi),
    psi_grados: grados(psi),
    dentro_fov: psi <= radianes(e.fov_grados) && cosPhi > 0 && cosPsi > 0 && d > 0,
    dentro_cono: grados(phi) <= e.semiangulo_grados + 1e-9,
    radio_huella_m: dz * Math.tan(radianes(e.semiangulo_grados)),
    radio_fov_m: conLimite ? dz * Math.tan(radianes(e.fov_grados)) : null,
    corte_fov_m: conLimite ? dz / Math.cos(radianes(e.fov_grados)) : null,
  }
}

/** Desplazamiento lateral x que da la distancia d (d >= dz), como GeometryConfig.lateral_offset_for_distance. */
export function desplazamientoParaDistancia(dz: number, d: number): number {
  if (d < dz) throw new RangeError(`La distancia (${d}) no puede ser menor que dz (${dz})`)
  return Math.sqrt(d ** 2 - dz ** 2)
}

export function distanciaParaDesplazamiento(dz: number, x: number): number {
  return Math.sqrt(dz ** 2 + x ** 2)
}
