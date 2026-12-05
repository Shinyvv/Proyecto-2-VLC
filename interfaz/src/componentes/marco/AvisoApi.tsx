import { useQueryClient } from '@tanstack/react-query'
import { OctagonX, RefreshCw } from 'lucide-react'
import { useEffect, useRef } from 'react'

import { useSalud } from '@/api/consultas'
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/componentes/ui/alert'
import { Button } from '@/componentes/ui/button'

/** Franja bajo la navegación cuando la API local no responde. Nunca vacía la página. */
export function AvisoApi() {
  const salud = useSalud()
  const clienteConsultas = useQueryClient()
  const habiaFallado = useRef(false)

  // Al volver la conexión, se repiten las consultas que fallaron mientras no había API
  useEffect(() => {
    if (salud.isError) {
      habiaFallado.current = true
    } else if (salud.isSuccess && habiaFallado.current) {
      habiaFallado.current = false
      void clienteConsultas.refetchQueries({ predicate: (consulta) => consulta.state.status === 'error' })
    }
  }, [salud.isError, salud.isSuccess, clienteConsultas])

  if (!salud.isError) return null

  return (
    <div className="shrink-0 border-b px-4 py-2" role="status">
      <Alert variant="destructive">
        <OctagonX aria-hidden />
        <AlertTitle>No se puede conectar con la API local</AlertTitle>
        <AlertDescription>
          Arranca el servidor con <code className="cifra text-foreground">python -m servidor</code> desde la carpeta
          del proyecto. Se vuelve a intentar cada 5 s.
        </AlertDescription>
        <AlertAction>
          <Button size="sm" variant="outline" onClick={() => void salud.refetch()} disabled={salud.isFetching}>
            <RefreshCw className={salud.isFetching ? 'animate-spin' : undefined} aria-hidden />
            Reintentar
          </Button>
        </AlertAction>
      </Alert>
    </div>
  )
}
