import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'

import { clienteConsultas } from '@/api/consultas'
import { TooltipProvider } from '@/componentes/ui/tooltip'
import { enrutador } from '@/rutas'

import './index.css'

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <QueryClientProvider client={clienteConsultas}>
      <TooltipProvider delayDuration={300}>
        <RouterProvider router={enrutador} />
      </TooltipProvider>
    </QueryClientProvider>
  </StrictMode>,
)
