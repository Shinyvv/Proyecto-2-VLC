/**
 * Escena 3D de la portada: composición fija (receptor a d = 6.5 m, FOV 60°, aire limpio), sin
 * pedir nada a la API, para que el rayo, el cono del LED y el FOV se lean de un vistazo.
 * Solo se gira con el ratón: sin zoom (la rueda desplaza la página, que en Inicio tiene scroll)
 * ni desplazamiento. Se pinta bajo demanda, con DPR 1, como la de Explorar.
 */

import { Line, OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'

import { DZ_M } from '@/explorar/parametros'
import { ALTO_NAVE, ALTURA_RX, Carril, ConoFov, ConoLed, Led, Nave, Receptor, type Punto } from '@/explorar/escena/piezas'
import { geometria } from '@/lib/geometria'
import { base, series } from '@/tema/tokens'

const DISTANCIA_M = 6.5
const FOV_GRADOS = 60
const SEMIANGULO_GRADOS = 60

const X = Math.sqrt(DISTANCIA_M ** 2 - DZ_M ** 2)
const GEOMETRIA = geometria({
  tx_m: [0, 0, ALTO_NAVE],
  altura_rx_m: ALTURA_RX,
  desplazamiento_m: X,
  semiangulo_grados: SEMIANGULO_GRADOS,
  fov_grados: FOV_GRADOS,
})
const RAYO: Punto[] = [[0, ALTO_NAVE - 0.1, 0], [X, ALTURA_RX + 0.06, 0]]
const OBJETIVO: Punto = [3.6, 2.2, 0]

export default function EscenaPortada() {
  return (
    <Canvas
      frameloop="demand"
      dpr={1}
      camera={{ fov: 38, near: 0.1, far: 200, position: [-6.5, 8.5, 17] }}
      gl={{ antialias: true }}
      onCreated={({ camera }) => camera.lookAt(...OBJETIVO)}
    >
      <color attach="background" args={[base.lienzo]} />
      <Nave rejilla />
      <Led />
      <ConoLed semiangulo={SEMIANGULO_GRADOS} />
      <ConoFov x={X} fov={FOV_GRADOS} />
      <Carril corteFov={GEOMETRIA.radio_fov_m} />
      <Line points={RAYO} color={GEOMETRIA.dentro_fov ? series['chart-3'] : base.mutedForeground} lineWidth={2} />
      <Receptor x={X} />
      <OrbitControls
        target={OBJETIVO}
        enableZoom={false}
        enablePan={false}
        enableDamping={false}
        maxPolarAngle={Math.PI / 2 - 0.02}
      />
    </Canvas>
  )
}
