/**
 * Aviso bajo la barra de Región operativa: si el mapa corresponde al escenario de Explorar (y por
 * tanto se marca su punto) o en qué difiere, con la acción que lo resuelve. Neutro, sin color de
 * estado: informa de qué se está viendo, no de si el enlace cumple.
 */

import { Info, RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'

import type { Esquemas } from '@/api/cliente'
import { Alert, AlertAction, AlertDescription } from '@/componentes/ui/alert'
import { Button } from '@/componentes/ui/button'
import { TEXTO_MODO } from '@/experimentos/catalogo'
import type { ModoBarrido } from '@/experimentos/resultados'
import type { Parametros } from '@/explorar/parametros'

import { resumenEscenario, textoDiferencias } from './datos'
import type { Fuente } from './estado'

type Diferencia = Esquemas['Diferencia']

export const TEXTO_BETA = 'El mapa β × d no admite el modo de polvo Beta: su β medio lo fija β máximo, no β.'

interface Props {
  fuente: Fuente
  modo: ModoBarrido
  parametros: Parametros
  diferencias: { data?: { coincide: boolean; diferencias: Diferencia[] }; error: Error | null; isPending: boolean }
  /** Texto cuando el punto cae fuera de la malla; null si cae dentro. */
  fuera: string | null
  alCalcularMiEscenario: () => void
  alCambiarModo: (m: ModoBarrido) => void
  ocupado: boolean
}

function enumerar(partes: string[]): string {
  return partes.length < 2 ? (partes[0] ?? '') : `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}`
}

function Caja({ children, accion }: { children: ReactNode; accion?: ReactNode }) {
  return (
    <Alert className="min-h-11 border-borde-fuerte py-2 has-data-[slot=alert-action]:pr-60" role="status">
      <Info aria-hidden />
      <AlertDescription className="text-xs leading-4 text-muted-foreground">{children}</AlertDescription>
      {accion && <AlertAction className="top-1/2 -translate-y-1/2">{accion}</AlertAction>}
    </Alert>
  )
}

export function AvisoRegion({ fuente, modo, parametros, diferencias, fuera, alCalcularMiEscenario, alCambiarModo, ocupado }: Props) {
  const esBeta = parametros.modelo_polvo === 'beta'
  const mapa = `E5 (polvo ${TEXTO_MODO[modo].toLowerCase()})`
  const sufijoFuera = fuera ? `, pero ${fuera}` : ': se marca tu punto'

  if (fuente === 'mi') {
    if (esBeta) return <Caja>{TEXTO_BETA} Cambia el modelo de polvo a lognormal o fijo en Explorar para calcularlo.</Caja>
    return (
      <Caja>
        Mapa de tu escenario de Explorar ({resumenEscenario(parametros)}); β y d son los ejes{sufijoFuera}.
      </Caja>
    )
  }

  if (diferencias.isPending) return <Caja>Comparando tu escenario de Explorar con {mapa}.</Caja>
  if (diferencias.error || !diferencias.data) {
    return <Caja>No se pudo comparar tu escenario con {mapa}: {diferencias.error?.message ?? 'sin respuesta'}. Tu punto no se marca.</Caja>
  }
  if (diferencias.data.coincide) return <Caja>Tu escenario de Explorar coincide con {mapa}{sufijoFuera}.</Caja>

  const difs = diferencias.data.diferencias
  const soloModo = difs.length === 1 && difs[0].campo === 'modelo_polvo' && (difs[0].valor === 'lognormal' || difs[0].valor === 'fijo')
  const accion = soloModo ? (
    <Button variant="secondary" size="sm" onClick={() => alCambiarModo(difs[0].valor as ModoBarrido)} disabled={ocupado}>
      Ver E5 con polvo {TEXTO_MODO[difs[0].valor as ModoBarrido].toLowerCase()}
    </Button>
  ) : esBeta ? null : (
    <Button variant="secondary" size="sm" onClick={alCalcularMiEscenario} disabled={ocupado}>
      <RefreshCw aria-hidden />
      Calcular para mi escenario
    </Button>
  )
  return (
    <Caja accion={accion}>
      Tu escenario difiere de {mapa} en {enumerar(textoDiferencias(difs))}. Tu punto no se marca.
      {esBeta && ` ${TEXTO_BETA}`}
    </Caja>
  )
}
