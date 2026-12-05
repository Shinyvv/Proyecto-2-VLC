/**
 * Etiquetas de la escena 3D como una capa DOM sobre el lienzo.
 *
 * Propia en lugar de <Html> de drei: drei crea una raíz de React por etiqueta y, con StrictMode,
 * la crea y la desmonta sobre el mismo elemento; el desmontaje diferido borra el contenido y la
 * etiqueta queda en blanco. Aquí las etiquetas son nodos normales del árbol de React y un único
 * componente dentro del Canvas las coloca proyectando su ancla 3D en cada fotograma que se pinta.
 */

import { invalidate, useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'

import { cn } from '@/lib/utils'

type Punto3D = [number, number, number]

/** Anclas registradas: id -> posición 3D (coordenadas de three) y nodo DOM a mover. */
export type RegistroEtiquetas = Map<string, { posicion: THREE.Vector3; nodo: HTMLDivElement }>

/** Dentro del Canvas: proyecta cada ancla y mueve su nodo (sin renders de React). */
export function ProyectorEtiquetas({ registro }: { registro: RegistroEtiquetas }) {
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera, size }) => {
    camera.updateMatrixWorld()
    registro.forEach(({ posicion, nodo }) => {
      v.copy(posicion).project(camera)
      const delante = v.z > -1 && v.z < 1
      nodo.style.transform = `translate3d(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px, 0)`
      nodo.style.visibility = delante ? 'visible' : 'hidden'
    })
  })
  return null
}

interface PropsAncla {
  id: string
  posicion: Punto3D
  registro: RegistroEtiquetas
  /** Centrada sobre el ancla (marcas del carril) o encima y a la derecha (tarjetas). */
  centrada?: boolean
  children: ReactNode
}

/** Fuera del Canvas: un nodo que el proyector coloca sobre su ancla. */
export function Ancla({ id, posicion, registro, centrada = false, children }: PropsAncla) {
  const nodo = useRef<HTMLDivElement>(null)
  const [x, y, z] = posicion

  useLayoutEffect(() => {
    if (!nodo.current) return undefined
    registro.set(id, { posicion: new THREE.Vector3(x, y, z), nodo: nodo.current })
    invalidate() // un fotograma para colocarla
    return () => {
      registro.delete(id)
    }
  }, [id, x, y, z, registro])

  return (
    // Oculta hasta que el proyector la coloque: evita un destello en la esquina
    <div ref={nodo} className="absolute top-0 left-0 will-change-transform" style={{ visibility: 'hidden' }}>
      <div className={cn('w-max', centrada ? '-translate-x-1/2 -translate-y-1/2' : '-translate-y-full')}>{children}</div>
    </div>
  )
}

/** Tarjeta de etiqueta (LED, receptor). */
export function TarjetaEtiqueta({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-md border border-borde-fuerte bg-popover px-2 py-1 text-[11px] leading-4 shadow-flotante">
      {children}
    </div>
  )
}
