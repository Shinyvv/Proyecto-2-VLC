/**
 * Piezas de la escena 3D esquemática que no dependen del estado de Explorar: la nave, el LED con
 * su cono, el FOV del receptor, el carril, el polvo y el receptor. Las usan Explorar (Escena3D) y
 * la portada de Inicio (EscenaPortada). Coordenadas de three.js: y hacia arriba.
 */

import { Line } from '@react-three/drei'
import { memo, useMemo } from 'react'
import * as THREE from 'three'

import { base, escena as tokensEscena, factores, series } from '@/tema/tokens'

import { DZ_M, X_MAX_M } from '../parametros'

export const ALTO_NAVE = 5
export const MEDIA_NAVE = 10
export const ALTURA_RX = 1

export const Nave = memo(function Nave({ rejilla }: { rejilla: boolean }) {
  const aristas = useMemo(() => {
    const caja = new THREE.BoxGeometry(2 * MEDIA_NAVE, ALTO_NAVE, 2 * MEDIA_NAVE)
    return new THREE.EdgesGeometry(caja)
  }, [])
  return (
    <group>
      <lineSegments geometry={aristas} position={[0, ALTO_NAVE / 2, 0]}>
        <lineBasicMaterial color="#ffffff" transparent opacity={0.14} />
      </lineSegments>
      {rejilla && <gridHelper args={[2 * MEDIA_NAVE, 2 * MEDIA_NAVE, '#3a3a42', '#1c1c22']} />}
    </group>
  )
})

export const Led = memo(function Led() {
  return (
    <mesh position={[0, ALTO_NAVE - 0.05, 0]}>
      <boxGeometry args={[0.7, 0.1, 0.7]} />
      <meshBasicMaterial color={series['chart-4']} />
    </mesh>
  )
})

/** Cono de media potencia del LED hasta el plano del receptor. */
export const ConoLed = memo(function ConoLed({ semiangulo }: { semiangulo: number }) {
  const radio = DZ_M * Math.tan((semiangulo * Math.PI) / 180)
  return (
    <mesh position={[0, ALTO_NAVE - DZ_M / 2, 0]}>
      <coneGeometry args={[radio, DZ_M, 64, 1, true]} />
      <meshBasicMaterial color={tokensEscena.conoLed} transparent opacity={tokensEscena.opacidadCono} depthWrite={false} side={THREE.FrontSide} />
    </mesh>
  )
})

/** Campo de visión del receptor, abierto hacia el techo. */
export function ConoFov({ x, fov }: { x: number; fov: number }) {
  const alto = ALTO_NAVE - ALTURA_RX
  const radio = Math.min(alto * Math.tan((Math.min(fov, 89) * Math.PI) / 180), 14)
  return (
    <mesh position={[x, ALTURA_RX + alto / 2, 0]} rotation={[Math.PI, 0, 0]}>
      <coneGeometry args={[radio, alto, 64, 1, true]} />
      <meshBasicMaterial color={factores.geometria} transparent opacity={0.07} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  )
}

// Las Line de drei rehacen su geometría cuando cambia la identidad de `points`: los puntos fijos
// se crean una sola vez y las piezas estáticas van memorizadas (cada cambio de parámetro las repintaría)
export type Punto = [number, number, number]
const PUNTOS_CARRIL: Punto[] = [[0, ALTURA_RX, 0], [X_MAX_M, ALTURA_RX, 0]]
const PUNTOS_MARCAS: Punto[][] = Array.from({ length: X_MAX_M + 1 }, (_, m) => [[m, ALTURA_RX - 0.08, 0], [m, ALTURA_RX + 0.08, 0]])
const PUNTOS_POSTE: Punto[] = [[0, 0, 0], [0, ALTURA_RX - 0.06, 0]]

export const Carril = memo(function Carril({ corteFov }: { corteFov: number | null }) {
  const puntosCorte = useMemo<Punto[] | null>(
    () => (corteFov !== null && corteFov < X_MAX_M ? [[corteFov, ALTURA_RX - 0.2, 0], [corteFov, ALTURA_RX + 0.35, 0]] : null),
    [corteFov],
  )
  return (
    <group>
      <Line points={PUNTOS_CARRIL} color="#ffffff" transparent opacity={0.28} lineWidth={1} />
      {PUNTOS_MARCAS.map((puntos, m) => (
        <Line key={m} points={puntos} color="#ffffff" transparent opacity={0.35} lineWidth={1} />
      ))}
      {puntosCorte && <Line points={puntosCorte} color={series['chart-8']} lineWidth={2} />}
    </group>
  )
})

export const Polvo = memo(function Polvo({ n, opacidad }: { n: number; opacidad: number }) {
  // Posiciones fijas (generador con semilla): el polvo no se mueve (animación mínima)
  const posiciones = useMemo(() => {
    let s = 12345
    const azar = () => {
      s = (s * 1664525 + 1013904223) % 4294967296
      return s / 4294967296
    }
    const datos = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      datos[3 * i] = -1.5 + azar() * 13
      datos[3 * i + 1] = 0.2 + azar() * (ALTO_NAVE - 0.4)
      datos[3 * i + 2] = -3 + azar() * 6
    }
    return datos
  }, [n])
  if (n === 0) return null
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[posiciones, 3]} />
      </bufferGeometry>
      <pointsMaterial color={factores.polvo} size={0.07} transparent opacity={opacidad} depthWrite={false} />
    </points>
  )
})

export function Receptor({ x, fantasma = false }: { x: number; fantasma?: boolean }) {
  const opacidad = fantasma ? 0.35 : 1
  return (
    <group position={[x, 0, 0]}>
      <Line points={PUNTOS_POSTE} color="#ffffff" transparent opacity={0.25 * opacidad} lineWidth={1} />
      <mesh position={[0, ALTURA_RX, 0]}>
        <boxGeometry args={[0.38, 0.12, 0.38]} />
        <meshBasicMaterial color={fantasma ? base.mutedForeground : base.foreground} transparent opacity={opacidad} />
      </mesh>
    </group>
  )
}
