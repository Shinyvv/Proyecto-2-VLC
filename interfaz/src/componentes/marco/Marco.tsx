import { Outlet } from 'react-router'

import { AvisoApi } from './AvisoApi'
import { Navegacion } from './Navegacion'

/**
 * Marco común: navegación fija arriba y la sección debajo.
 * Cada página decide si tiene scroll (Inicio) o si ocupa la altura justa (Explorar, Región).
 */
export function Marco() {
  return (
    <div className="flex h-dvh flex-col">
      <Navegacion />
      <AvisoApi />
      <main className="min-h-0 flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  )
}
