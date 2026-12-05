/**
 * Explorar: controles a la izquierda, escena 3D en el centro y resultados a la derecha, sin scroll
 * de página a 1366 × 768 (barra 44 + cuerpo). Empieza en E0; al volver a la sección se conserva el
 * estado (vive en el almacén).
 */

import { OctagonX } from 'lucide-react'
import { lazy, Suspense, useEffect } from 'react'

import { TextoAviso } from '@/componentes/estado/TextoAviso'
import { Alert, AlertDescription, AlertTitle } from '@/componentes/ui/alert'
import { Button } from '@/componentes/ui/button'
import { Skeleton } from '@/componentes/ui/skeleton'
import { useExplorar } from '@/explorar/almacen'
import { BarraExplorar } from '@/explorar/BarraExplorar'
import { useParametrosEscenario } from '@/explorar/consultas'
import { PanelControles } from '@/explorar/controles/PanelControles'
import { useDatos } from '@/explorar/datos'
import { ProveedorDatos } from '@/explorar/ProveedorDatos'
import { PanelResultados } from '@/explorar/PanelResultados'
import { cn } from '@/lib/utils'

const Escena3D = lazy(() => import('@/explorar/escena/Escena3D'))

const ESCENARIO_INICIAL = 'E0'

function Lienzo() {
  const { invalido, errores, punto, dibujados } = useDatos()
  return (
    <section className="relative min-w-0 flex-1 overflow-hidden bg-lienzo" aria-label="Escena de la nave">
      <div className={cn('absolute inset-0 transition-opacity duration-150', invalido && 'opacity-50')}>
        <Suspense fallback={<Skeleton className="absolute inset-0 rounded-none bg-lienzo" />}>
          <Escena3D />
        </Suspense>
      </div>

      {invalido ? (
        <Alert variant="destructive" className="absolute inset-x-3 top-3 w-auto border-no-cumple/40 bg-popover/95">
          <OctagonX aria-hidden />
          <AlertTitle>Mostrando el último estado válido</AlertTitle>
          <AlertDescription className="text-xs leading-4">
            {errores.map((e, i) => (
              <p key={i}>
                Corrige: <TextoAviso texto={e.mensaje} />
              </p>
            ))}
          </AlertDescription>
        </Alert>
      ) : (
        <p className="pointer-events-none absolute top-2.5 left-3 text-[11px] text-texto-tenue">
          Arrastra el receptor · arrastra el fondo para girar · rueda para zoom · flechas para mover el receptor
        </p>
      )}

      {punto && (
        <p className="cifra pointer-events-none absolute bottom-2.5 left-3 text-[11px] text-texto-tenue">
          {punto.realizaciones_usadas} realizaciones en {Math.round(punto.tiempo_ms)} ms
          {punto.vista_previa && ' (vista previa)'} · LOS de primer orden, sin multitrayecto · semilla {dibujados.semilla}
          {punto.en_cache && ' · en caché'}
        </p>
      )}
    </section>
  )
}

export default function Explorar() {
  const parametros = useExplorar((s) => s.parametros)
  const cargarEscenario = useExplorar((s) => s.cargarEscenario)
  const inicial = useParametrosEscenario(ESCENARIO_INICIAL, parametros === null)

  useEffect(() => {
    if (parametros === null && inicial.data) cargarEscenario(inicial.data)
  }, [parametros, inicial.data, cargarEscenario])

  if (!parametros) {
    return inicial.error ? (
      <div className="mx-auto max-w-lg p-6">
        <Alert variant="destructive">
          <AlertTitle>No se pudo cargar el escenario {ESCENARIO_INICIAL}</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-2 text-xs">
            {inicial.error.message}
            <Button variant="outline" size="sm" onClick={() => void inicial.refetch()}>
              Reintentar
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    ) : (
      <div className="flex h-full flex-col" aria-busy="true" aria-label="Cargando Explorar">
        <Skeleton className="h-11 rounded-none" />
        <div className="flex min-h-0 flex-1 gap-px">
          <Skeleton className="w-[260px] rounded-none" />
          <Skeleton className="flex-1 rounded-none bg-lienzo" />
          <Skeleton className="w-[340px] rounded-none" />
        </div>
      </div>
    )
  }

  return (
    <ProveedorDatos parametros={parametros}>
      <div className="flex h-full flex-col">
        <BarraExplorar />
        <div className="flex min-h-0 flex-1">
          <PanelControles />
          <Lienzo />
          <PanelResultados />
        </div>
      </div>
    </ProveedorDatos>
  )
}
