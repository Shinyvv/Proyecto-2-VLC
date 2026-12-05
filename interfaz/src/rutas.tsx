import type { ComponentType } from 'react'
import { createBrowserRouter } from 'react-router'

import { Marco } from '@/componentes/marco/Marco'
import { ErrorDeRuta } from '@/paginas/ErrorDeRuta'

/** Carga diferida de cada sección: la escena 3D y Plotly solo se descargan donde se usan. */
const pagina = (cargar: () => Promise<{ default: ComponentType }>) => async () => ({
  Component: (await cargar()).default,
})

export const enrutador = createBrowserRouter([
  {
    path: '/',
    Component: Marco,
    HydrateFallback: () => null,
    children: [
      {
        // Ruta sin ruta propia: si una sección falla, el error se pinta dentro del marco y la navegación sigue
        errorElement: <ErrorDeRuta />,
        children: [
          { index: true, lazy: pagina(() => import('@/paginas/Inicio')) },
          { path: 'explorar', lazy: pagina(() => import('@/paginas/Explorar')) },
          { path: 'region', lazy: pagina(() => import('@/paginas/Region')) },
          { path: 'experimentos', lazy: pagina(() => import('@/paginas/Experimentos')) },
          { path: 'experimentos/:clave', lazy: pagina(() => import('@/paginas/Experimento')) },
          { path: 'metodo', lazy: pagina(() => import('@/paginas/Metodo')) },
          { path: 'conclusiones', lazy: pagina(() => import('@/paginas/Conclusiones')) },
          { path: '*', lazy: pagina(() => import('@/paginas/NoEncontrada')) },
        ],
      },
    ],
  },
])
