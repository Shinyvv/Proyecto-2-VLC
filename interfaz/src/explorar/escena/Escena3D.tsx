/**
 * Escena 3D esquemática de la nave (React Three Fiber + drei). Propia: la escena no existe en shadcn.
 * Casi estática: solo se pinta cuando cambian los parámetros o la cámara (frameloop="demand"),
 * con DPR 1 y sin sombras para la Intel UHD 620 del equipo objetivo.
 *
 * Coordenadas: el motor usa z hacia arriba; three.js usa y hacia arriba. motor (x, y, z) -> three (x, z, y).
 */

import { Line, OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { memo, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import * as THREE from 'three'

import { EtiquetaEstado } from '@/componentes/estado/EtiquetaEstado'
import * as formato from '@/lib/formato'
import { base, escena as tokensEscena, factores, series } from '@/tema/tokens'

import { useExplorar, type Camara } from '../almacen'
import { useDatos } from '../datos'
import { acotar, alPaso, desplazamientoDe, distanciaDe, DZ_M, RANGOS, X_MAX_M } from '../parametros'
import { Ancla, ProyectorEtiquetas, TarjetaEtiqueta, type RegistroEtiquetas } from './etiquetas'

const ALTO_NAVE = 5
const MEDIA_NAVE = 10
const ALTURA_RX = 1
const OBJETIVO: [number, number, number] = [4.5, 2.2, 0]

const POSES: Record<Camara, { posicion: [number, number, number]; objetivo: [number, number, number] }> = {
  perspectiva: { posicion: [-3.5, 7.5, 13], objetivo: OBJETIVO },
  lateral: { posicion: [4.5, 2.6, 17], objetivo: [4.5, 2.6, 0] },
  superior: { posicion: [4.5, 19, 0.01], objetivo: [4.5, 0, 0] },
}

const DURACION_TRANSICION_MS = 400 // P5

/** Lo que se usa de los OrbitControls de drei (evita depender de los tipos de three-stdlib). */
type OrbitControlsImpl = { enabled: boolean; target: THREE.Vector3; update: () => void }

// --- Cámara con transición breve al cambiar de vista -------------------------------------------

function CamaraAnimada({ camara }: { camara: Camara }) {
  const { camera, controls, invalidate } = useThree()
  const animacion = useRef<{ t0: number; desde: THREE.Vector3; hasta: THREE.Vector3; objDesde: THREE.Vector3; objHasta: THREE.Vector3 } | null>(null)
  const colocada = useRef(false)

  useEffect(() => {
    const control = controls as unknown as OrbitControlsImpl | null
    if (!control) return
    const pose = POSES[camara]
    if (!colocada.current) {
      camera.position.set(...pose.posicion)
      control.target.set(...pose.objetivo)
      control.update()
      colocada.current = true
      invalidate()
      return
    }
    animacion.current = {
      t0: performance.now(),
      desde: camera.position.clone(),
      hasta: new THREE.Vector3(...pose.posicion),
      objDesde: control.target.clone(),
      objHasta: new THREE.Vector3(...pose.objetivo),
    }
    invalidate()
  }, [camara, controls, camera, invalidate])

  useFrame(() => {
    const a = animacion.current
    const control = controls as unknown as OrbitControlsImpl | null
    if (!a || !control) return
    const k = Math.min(1, (performance.now() - a.t0) / DURACION_TRANSICION_MS)
    const suave = 1 - (1 - k) ** 3
    camera.position.lerpVectors(a.desde, a.hasta, suave)
    control.target.lerpVectors(a.objDesde, a.objHasta, suave)
    control.update()
    if (k < 1) invalidate()
    else animacion.current = null
  })
  return null
}

// --- Elementos de la escena ----------------------------------------------------------------------

const Nave = memo(function Nave({ rejilla }: { rejilla: boolean }) {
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

const Led = memo(function Led() {
  return (
    <mesh position={[0, ALTO_NAVE - 0.05, 0]}>
      <boxGeometry args={[0.7, 0.1, 0.7]} />
      <meshBasicMaterial color={series['chart-4']} />
    </mesh>
  )
})

/** Cono de media potencia del LED hasta el plano del receptor. */
const ConoLed = memo(function ConoLed({ semiangulo }: { semiangulo: number }) {
  const radio = DZ_M * Math.tan((semiangulo * Math.PI) / 180)
  return (
    <mesh position={[0, ALTO_NAVE - DZ_M / 2, 0]}>
      <coneGeometry args={[radio, DZ_M, 64, 1, true]} />
      <meshBasicMaterial color={tokensEscena.conoLed} transparent opacity={tokensEscena.opacidadCono} depthWrite={false} side={THREE.FrontSide} />
    </mesh>
  )
})

/** Campo de visión del receptor, abierto hacia el techo. */
function ConoFov({ x, fov }: { x: number; fov: number }) {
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
type Punto = [number, number, number]
const PUNTOS_CARRIL: Punto[] = [[0, ALTURA_RX, 0], [X_MAX_M, ALTURA_RX, 0]]
const PUNTOS_MARCAS: Punto[][] = Array.from({ length: X_MAX_M + 1 }, (_, m) => [[m, ALTURA_RX - 0.08, 0], [m, ALTURA_RX + 0.08, 0]])
const PUNTOS_POSTE: Punto[] = [[0, 0, 0], [0, ALTURA_RX - 0.06, 0]]

const Carril = memo(function Carril({ corteFov }: { corteFov: number | null }) {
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

const Polvo = memo(function Polvo({ n, opacidad }: { n: number; opacidad: number }) {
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

function Receptor({ x, fantasma = false }: { x: number; fantasma?: boolean }) {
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

/** Asa invisible y más grande que el receptor para arrastrarlo por el carril. */
function AsaReceptor({ x }: { x: number }) {
  const { camera, controls, raycaster, invalidate } = useThree()
  const { cambiar, iniciarArrastre, terminarArrastre } = useExplorar.getState()
  const arrastrando = useRef(false)
  const punto = useMemo(() => new THREE.Vector3(), [])

  const xDesdePuntero = (e: ThreeEvent<PointerEvent>): number | null => {
    // Plano de arrastre: el que más mira a la cámara entre el vertical del carril y el horizontal
    const direccion = camera.getWorldDirection(new THREE.Vector3())
    const plano = Math.abs(direccion.z) >= Math.abs(direccion.y)
      ? new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
      : new THREE.Plane(new THREE.Vector3(0, 1, 0), -ALTURA_RX)
    raycaster.setFromCamera(e.pointer, camera)
    return raycaster.ray.intersectPlane(plano, punto) ? punto.x : null
  }

  const control = () => controls as unknown as OrbitControlsImpl | null

  return (
    <mesh
      position={[x, ALTURA_RX, 0]}
      onPointerOver={() => (document.body.style.cursor = 'ew-resize')}
      onPointerOut={() => !arrastrando.current && (document.body.style.cursor = '')}
      onPointerDown={(e) => {
        e.stopPropagation()
        ;(e.target as Element).setPointerCapture(e.pointerId)
        arrastrando.current = true
        const c = control()
        if (c) c.enabled = false
        iniciarArrastre()
      }}
      onPointerMove={(e) => {
        if (!arrastrando.current) return
        const nuevaX = xDesdePuntero(e)
        if (nuevaX !== null) {
          cambiar({ distancia_m: distanciaDe(nuevaX) })
          invalidate()
        }
      }}
      onPointerUp={(e) => {
        ;(e.target as Element).releasePointerCapture(e.pointerId)
        arrastrando.current = false
        document.body.style.cursor = ''
        const c = control()
        if (c) c.enabled = true
        terminarArrastre()
      }}
    >
      <boxGeometry args={[0.9, 0.9, 0.9]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  )
}

function Contenido({ registro }: { registro: RegistroEtiquetas }) {
  const { dibujados, geometria, geometriaA, geometriaApi, punto } = useDatos()
  const capas = useExplorar((s) => s.capas)
  const camara = useExplorar((s) => s.camara)
  const { invalidate } = useThree()

  const x = desplazamientoDe(dibujados.distancia_m)
  const xA = geometriaA ? desplazamientoDe(geometriaA.distancia_m) : null
  const rayo = useMemo<Punto[]>(() => [[0, ALTO_NAVE - 0.1, 0], [x, ALTURA_RX + 0.06, 0]], [x])
  const medio: [number, number, number] = [x / 2, (ALTO_NAVE + ALTURA_RX) / 2, 0]
  const corteFov = geometria.radio_fov_m

  // Cualquier cambio de datos o capas pide un fotograma (frameloop="demand")
  useEffect(() => invalidate(), [dibujados, geometriaApi, punto, capas, geometriaA, invalidate])

  return (
    <>
      <color attach="background" args={[base.lienzo]} />
      <CamaraAnimada camara={camara} />
      <Nave rejilla={capas.rejilla} />
      <Led />
      {capas.cono && <ConoLed semiangulo={geometriaApi?.semiangulo_grados ?? 60} />}
      {capas.fov && <ConoFov x={x} fov={dibujados.fov_grados} />}
      <Carril corteFov={corteFov} />
      {capas.rayo && (
        <Line
          points={rayo}
          color={geometria.dentro_fov ? series['chart-3'] : base.mutedForeground}
          lineWidth={2}
          dashed={!geometria.dentro_fov}
          dashSize={0.25}
          gapSize={0.15}
        />
      )}
      {capas.polvo && geometriaApi && <Polvo n={geometriaApi.particulas_polvo} opacidad={geometriaApi.opacidad_polvo} />}
      {capas.obstaculo && geometriaApi && geometriaApi.opacidad_obstaculo > 0 && (
        <mesh position={medio}>
          <boxGeometry args={[0.9, 0.9, 0.9]} />
          <meshBasicMaterial color={factores.bloqueo} transparent opacity={geometriaApi.opacidad_obstaculo * 0.85} depthWrite={false} />
        </mesh>
      )}
      {xA !== null && <Receptor x={xA} fantasma />}
      <Receptor x={x} />
      <AsaReceptor x={x} />
      <OrbitControls makeDefault enableDamping={false} minDistance={4} maxDistance={40} maxPolarAngle={Math.PI / 2 - 0.02} />
      <ProyectorEtiquetas registro={registro} />
    </>
  )
}

/** Etiquetas sobre el lienzo: marcas del carril, límite del FOV, LED y receptor. */
function CapaEtiquetas({ registro }: { registro: RegistroEtiquetas }) {
  const { dibujados, geometria, geometriaApi, punto } = useDatos()
  const etiquetas = useExplorar((s) => s.capas.etiquetas)
  const x = desplazamientoDe(dibujados.distancia_m)
  const corteFov = geometria.radio_fov_m
  const marcas = Array.from({ length: X_MAX_M / 2 + 1 }, (_, i) => 2 * i)

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {marcas.map((m) => (
        <Ancla key={m} id={`marca-${m}`} posicion={[m, ALTURA_RX - 0.25, 0]} registro={registro} centrada>
          <span className="cifra text-[10px] text-texto-tenue">{m} m</span>
        </Ancla>
      ))}
      {corteFov !== null && corteFov < X_MAX_M && (
        <Ancla id="limite-fov" posicion={[corteFov, ALTURA_RX + 0.55, 0]} registro={registro} centrada>
          <span className="cifra text-[10px] text-chart-8">Límite FOV</span>
        </Ancla>
      )}
      {etiquetas && (
        <>
          <Ancla id="led" posicion={[0.5, ALTO_NAVE - 0.15, 0]} registro={registro}>
            <TarjetaEtiqueta>
              <p className="etiqueta-bloque text-[10px]">LED</p>
              <p className="cifra">P_t {formato.potencia(geometriaApi?.p_t_efectiva_w)}</p>
              <p className="cifra">T_j {formato.temperatura(geometriaApi?.t_j_c)}</p>
            </TarjetaEtiqueta>
          </Ancla>
          <Ancla id="receptor" posicion={[x + 0.35, ALTURA_RX + 0.35, 0]} registro={registro}>
            <TarjetaEtiqueta>
              <p className="etiqueta-bloque text-[10px]">Receptor</p>
              <p className="cifra">d {formato.distancia(dibujados.distancia_m)} · ψ {formato.angulo(geometria.psi_grados)}</p>
              {punto && <EtiquetaEstado estado={punto.estado.enlace} />}
            </TarjetaEtiqueta>
          </Ancla>
        </>
      )}
    </div>
  )
}

/** Lienzo 3D. Con el foco en él, las flechas mueven el receptor 0.05 m de distancia (Mayús: 0.25 m). */
export default function Escena3D() {
  const cambiar = useExplorar((s) => s.cambiar)
  const parametros = useExplorar((s) => s.parametros)
  const [registro] = useState<RegistroEtiquetas>(() => new Map())

  const alPulsar = (e: KeyboardEvent) => {
    if (!parametros || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return
    e.preventDefault()
    // Pasos de distancia como el deslizador: un paso lateral fijo apenas cambia d junto al LED
    // (0.1 m de x en x = 0 son 0.001 m de d) y, redondeado a 0.01 m, el receptor no se movería
    const paso = (e.shiftKey ? 0.25 : RANGOS.distancia_m.paso) * (e.key === 'ArrowRight' ? 1 : -1)
    cambiar({ distancia_m: acotar(alPaso(parametros.distancia_m + paso, RANGOS.distancia_m.paso), RANGOS.distancia_m) })
  }

  return (
    <div
      className="absolute inset-0 rounded-none outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
      tabIndex={0}
      onKeyDown={alPulsar}
      role="application"
      aria-label="Escena 3D de la nave. Flechas izquierda y derecha para mover el receptor."
    >
      <Canvas frameloop="demand" dpr={1} camera={{ fov: 40, near: 0.1, far: 200, position: POSES.perspectiva.posicion }} gl={{ antialias: true }}>
        <Contenido registro={registro} />
      </Canvas>
      <CapaEtiquetas registro={registro} />
    </div>
  )
}
