import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from '@/componentes/ui/alert-dialog'

import type { PropsDialogoCarga } from './cargaEscenario'

/** Confirmación al cargar un escenario con cambios pendientes en Explorar (descartar o cancelar). */
export function DialogoCargaEscenario({ abierto, setAbierto, confirmacion, confirmar }: PropsDialogoCarga) {
  return (
    <AlertDialog open={abierto} onOpenChange={setAbierto}>
      {confirmacion && (
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>¿Cargar {confirmacion.clave} en Explorar?</AlertDialogTitle>
            <AlertDialogDescription>
              Hay {confirmacion.n === 1 ? '1 cambio' : `${confirmacion.n} cambios`} respecto de {confirmacion.desde}.
              Al cargar otro escenario se pierden, junto con el historial de deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmar}>Cargar {confirmacion.clave}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      )}
    </AlertDialog>
  )
}
