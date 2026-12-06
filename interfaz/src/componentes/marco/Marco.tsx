import { lazy, Suspense } from 'react'
import { Outlet } from 'react-router'

import { usePresentacion } from '@/presentacion/estado'

import { AvisoApi } from './AvisoApi'
import { Navegacion } from './Navegacion'

// El recorrido (guion, precarga, foco) solo se descarga al pulsar Presentar
const BarraPresentacion = lazy(() => import('@/presentacion/BarraPresentacion'))

/**
 * Marco común: navegación fija arriba y la sección debajo.
 * Cada página decide si tiene scroll (Inicio) o si ocupa la altura justa (Explorar, Región).
 * En modo presentación, la barra del recorrido va debajo de la sección, que se encoge para dejarle sitio.
 */
export function Marco() {
  const presentando = usePresentacion((s) => s.fase !== 'inactivo')
  return (
    <div className="flex h-dvh flex-col">
      <Navegacion />
      <AvisoApi />
      <main className="min-h-0 flex-1 overflow-y-auto">
        <Outlet />
      </main>
      {presentando && (
        <Suspense fallback={null}>
          <BarraPresentacion />
        </Suspense>
      )}
    </div>
  )
}
