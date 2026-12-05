import { useMemo, useState, type ReactNode } from 'react'

import { ErrorApi } from '@/api/cliente'
import { geometria, type SalidaGeometria } from '@/lib/geometria'

import { useExplorar } from './almacen'
import { useEstrangulado, useGeometriaApi, usePunto, useValidacion } from './consultas'
import { ContextoDatos, type DatosExplorar, type GeometriaApi, type RespuestaPunto } from './datos'
import { desplazamientoDe, type Parametros } from './parametros'

function geometriaDe(p: Parametros, api: GeometriaApi | undefined): SalidaGeometria {
  return geometria({
    tx_m: api ? [api.tx[0], api.tx[1], api.tx[2]] : [0, 0, 5],
    altura_rx_m: api?.rx[2] ?? 1,
    desplazamiento_m: desplazamientoDe(p.distancia_m),
    semiangulo_grados: api?.semiangulo_grados ?? 60,
    fov_grados: p.fov_grados,
  })
}

/** Calcula los datos de Explorar a partir de los parámetros del almacén y los comparte (useDatos). */
export function ProveedorDatos({ parametros, children }: { parametros: Parametros; children: ReactNode }) {
  const arrastrando = useExplorar((s) => s.arrastrando)
  const comparacionA = useExplorar((s) => s.comparacionA)

  const consulta = useEstrangulado({ p: parametros, vistaPrevia: arrastrando })
  const punto = usePunto(consulta.p, consulta.vistaPrevia)
  const puntoA = usePunto(comparacionA, false)
  const validacion = useValidacion(consulta.p)

  // Último estado válido: lo que se dibuja mientras haya errores (se guarda durante el render)
  const [ultimo, setUltimo] = useState<{ p: Parametros; punto: RespuestaPunto } | null>(null)
  if (punto.data && !punto.isPlaceholderData && punto.data !== ultimo?.punto) {
    setUltimo({ p: consulta.p, punto: punto.data })
  }

  const error422 = punto.error instanceof ErrorApi && punto.error.estado === 422 ? punto.error : null
  const erroresValidacion = validacion.data?.avisos.filter((a) => a.nivel === 'error')
  const errores = useMemo(
    () => (error422 ? error422.avisos.filter((a) => a.nivel === 'error') : erroresValidacion ?? []),
    [error422, erroresValidacion],
  )
  const invalido = errores.length > 0
  const dibujados = invalido && ultimo ? ultimo.p : parametros

  const geometriaApi = useGeometriaApi(invalido ? dibujados : consulta.p)

  const valor = useMemo<DatosExplorar>(
    () => ({
      parametros,
      dibujados,
      punto: ultimo?.punto,
      parametrosPunto: ultimo?.p,
      puntoA: puntoA.data,
      actualizando: punto.isFetching,
      invalido,
      errores,
      avisos: validacion.data?.avisos ?? [],
      geometria: geometriaDe(dibujados, geometriaApi.data),
      geometriaA: comparacionA ? geometriaDe(comparacionA, geometriaApi.data) : null,
      geometriaApi: geometriaApi.data,
      errorPunto: error422 ? null : punto.error,
    }),
    [parametros, dibujados, punto.isFetching, punto.error, puntoA.data, invalido, errores,
      validacion.data, geometriaApi.data, comparacionA, error422, ultimo],
  )

  return <ContextoDatos.Provider value={valor}>{children}</ContextoDatos.Provider>
}
