/**
 * Conclusiones (fase 1, 4.6 y 7): las cinco recomendaciones del documento, cada una con su
 * comparación A/B calculada en vivo con el motor y "Ver en Explorar", que la carga sobre E0 con A
 * fijado y B como estado actual. Si Explorar tiene cambios pendientes, pide confirmación.
 */

import { useNavigate } from 'react-router'

import { Alert, AlertDescription } from '@/componentes/ui/alert'
import { ESCENARIO_BASE, RECOMENDACIONES, type Recomendacion } from '@/conclusiones/contenido'
import { TarjetaConclusion } from '@/conclusiones/TarjetaConclusion'
import { useCargaEscenario } from '@/explorar/cargaEscenario'
import { useParametrosEscenario } from '@/explorar/consultas'
import { DialogoCargaEscenario } from '@/explorar/DialogoCargaEscenario'

export default function Conclusiones() {
  const base = useParametrosEscenario(ESCENARIO_BASE)
  const carga = useCargaEscenario()
  const navegar = useNavigate()

  const verEnExplorar = (r: Recomendacion) =>
    carga.pedir(ESCENARIO_BASE, {
      comparacion: { a: r.a, b: r.b },
      nombre: `la conclusión ${r.numero}`,
      despues: () => void navegar('/explorar'),
    })

  return (
    <section className="mx-auto flex max-w-[1340px] flex-col gap-2 px-6 pt-3 pb-3">
      <header className="flex items-end justify-between gap-6">
        <div className="flex flex-col gap-0.5">
          <p className="etiqueta-bloque">Conclusiones</p>
          <h1 className="text-lg leading-6 font-semibold">Cinco recomendaciones para desplegar VLC en planta</h1>
        </div>
        <p className="max-w-[640px] text-right text-[11px] leading-4 text-muted-foreground">
          Cada conclusión usa sus propios estados sobre {ESCENARIO_BASE}: los ajustes de Explorar no se aplican aquí. Cifras
          calculadas ahora con el motor
          {base.data && ` (${base.data.realizaciones} realizaciones, semilla ${base.data.semilla})`}. Ver en Explorar abre
          cada una con A fijado y B como estado actual.
        </p>
      </header>

      {base.isError && (
        <Alert variant="destructive">
          <AlertDescription>No se pudieron cargar los parámetros de {ESCENARIO_BASE}: {base.error.message}</AlertDescription>
        </Alert>
      )}
      {carga.error && (
        <Alert variant="destructive">
          <AlertDescription>{carga.error}</AlertDescription>
        </Alert>
      )}

      <ul className="flex flex-col gap-1.5">
        {RECOMENDACIONES.map((r) => (
          <li key={r.numero} data-presentacion={`conclusion-${r.numero}`}>
            <TarjetaConclusion r={r} base={base.data} alVerEnExplorar={verEnExplorar} cargandoExplorar={carga.cargando} />
          </li>
        ))}
      </ul>

      <DialogoCargaEscenario {...carga.dialogo} />
    </section>
  )
}
