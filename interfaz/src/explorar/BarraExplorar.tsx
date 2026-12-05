/**
 * Barra superior de Explorar: escenario de partida, cambios pendientes, deshacer y rehacer,
 * vista de cámara, capas de la escena, Comparar A/B e indicador principal del enlace (P6).
 */

import { useQueryClient } from '@tanstack/react-query'
import { Layers, Pin, PinOff, Redo2, RotateCcw, Undo2 } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useStore } from 'zustand'
import { useShallow } from 'zustand/react/shallow'

import { useEscenarios } from '@/api/consultas'
import { ESTADOS } from '@/componentes/estado/estados'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from '@/componentes/ui/alert-dialog'
import { Badge } from '@/componentes/ui/badge'
import { Button } from '@/componentes/ui/button'
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/componentes/ui/dropdown-menu'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/componentes/ui/select'
import { Separator } from '@/componentes/ui/separator'
import { ToggleGroup, ToggleGroupItem } from '@/componentes/ui/toggle-group'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/componentes/ui/tooltip'
import * as formato from '@/lib/formato'
import { cn } from '@/lib/utils'

import { CAPAS, deshacer, rehacer, useExplorar, type Camara } from './almacen'
import { opcionesEscenario } from './consultas'
import { useDatos } from './datos'
import { cambios } from './parametros'

/** Nombres cortos de los escenarios de partida (P14). */
const NOMBRES: Record<string, string> = { E0: 'Referencia', E6: 'Combinado' }

const VISTAS: { valor: Camara; texto: string; aria: string }[] = [
  { valor: 'perspectiva', texto: '3D', aria: 'Vista en perspectiva' },
  { valor: 'lateral', texto: 'Lateral', aria: 'Vista lateral' },
  { valor: 'superior', texto: 'Superior', aria: 'Vista superior' },
]

function ConAyuda({ texto, children }: { texto: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{texto}</TooltipContent>
    </Tooltip>
  )
}

// --- Escenario y cambios ------------------------------------------------------------------------

function SelectorEscenario() {
  const clienteQ = useQueryClient()
  const escenarios = useEscenarios()
  const [parametros, referencia, cargarEscenario] = useExplorar(
    useShallow((s) => [s.parametros, s.referencia, s.cargarEscenario] as const),
  )
  // El texto del diálogo se congela al abrirlo: así no cambia durante la animación de cierre
  const [confirmacion, setConfirmacion] = useState<{ clave: string; desde: string; n: number } | null>(null)
  const [abierto, setAbierto] = useState(false)
  const [cargando, setCargando] = useState(false)

  const partida = escenarios.data?.filter((e) => e.es_escenario_partida) ?? []
  const modificado = parametros && referencia ? cambios(referencia, parametros) : []

  const cargar = async (clave: string) => {
    setCargando(true)
    try {
      cargarEscenario(await clienteQ.fetchQuery(opcionesEscenario(clave)))
    } finally {
      setCargando(false)
    }
  }

  const elegir = (clave: string) => {
    if (clave === parametros?.escenario) return
    if (modificado.length > 0 && parametros) {
      setConfirmacion({ clave, desde: parametros.escenario, n: modificado.length })
      setAbierto(true)
    } else void cargar(clave)
  }

  return (
    <div className="flex items-center gap-2">
      <Select value={parametros?.escenario} onValueChange={elegir} disabled={cargando || partida.length === 0}>
        <SelectTrigger size="sm" className="w-[168px]" aria-label="Escenario de partida">
          <SelectValue placeholder="Escenario" />
        </SelectTrigger>
        <SelectContent>
          {partida.map((e) => (
            <SelectItem key={e.clave} value={e.clave}>
              <span className="cifra text-muted-foreground">{e.clave}</span>
              {NOMBRES[e.clave] ?? e.descripcion}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {modificado.length > 0 && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge variant="outline" tabIndex={0} className="border-atencion/40 text-atencion">
              Modificado
            </Badge>
          </TooltipTrigger>
          <TooltipContent className="max-w-72">
            <p className="mb-1 font-medium">Cambios respecto de {parametros?.escenario}</p>
            {modificado.map((c) => (
              <p key={c.campo} className="cifra">
                {c.etiqueta}: {c.antes} a {c.ahora}
              </p>
            ))}
          </TooltipContent>
        </Tooltip>
      )}

      <AlertDialog open={abierto} onOpenChange={setAbierto}>
        {confirmacion && (
          <AlertDialogContent size="sm">
            <AlertDialogHeader>
              <AlertDialogTitle>¿Cargar {confirmacion.clave}?</AlertDialogTitle>
              <AlertDialogDescription>
                Hay {confirmacion.n === 1 ? '1 cambio' : `${confirmacion.n} cambios`} respecto de {confirmacion.desde}.
                Al cargar otro escenario se pierden, junto con el historial de deshacer.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={() => void cargar(confirmacion.clave)}>Cargar {confirmacion.clave}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </div>
  )
}

// --- Historial ----------------------------------------------------------------------------------

/** Ctrl+Z deshace; Ctrl+Y o Ctrl+Mayús+Z rehace. Dentro de un campo de texto manda el campo. */
function useAtajosHistorial() {
  useEffect(() => {
    const alPulsar = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return
      const destino = e.target as HTMLElement | null
      if (destino && (destino.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(destino.tagName))) return
      const tecla = e.key.toLowerCase()
      if (tecla === 'z' && !e.shiftKey) {
        e.preventDefault()
        deshacer()
      } else if (tecla === 'y' || (tecla === 'z' && e.shiftKey)) {
        e.preventDefault()
        rehacer()
      }
    }
    window.addEventListener('keydown', alPulsar)
    return () => window.removeEventListener('keydown', alPulsar)
  }, [])
}

function Historial() {
  const pasados = useStore(useExplorar.temporal, (s) => s.pastStates.length)
  const futuros = useStore(useExplorar.temporal, (s) => s.futureStates.length)
  const [parametros, referencia, restablecer] = useExplorar(
    useShallow((s) => [s.parametros, s.referencia, s.restablecer] as const),
  )
  const sinCambios = !parametros || !referencia || cambios(referencia, parametros).length === 0
  useAtajosHistorial()

  return (
    <div className="flex items-center">
      <ConAyuda texto="Deshacer (Ctrl+Z)">
        <Button variant="ghost" size="icon-sm" onClick={deshacer} disabled={pasados === 0} aria-label="Deshacer">
          <Undo2 />
        </Button>
      </ConAyuda>
      <ConAyuda texto="Rehacer (Ctrl+Y)">
        <Button variant="ghost" size="icon-sm" onClick={rehacer} disabled={futuros === 0} aria-label="Rehacer">
          <Redo2 />
        </Button>
      </ConAyuda>
      <ConAyuda texto="Restablecer los valores del escenario">
        <Button variant="ghost" size="icon-sm" onClick={restablecer} disabled={sinCambios} aria-label="Restablecer">
          <RotateCcw />
        </Button>
      </ConAyuda>
    </div>
  )
}

// --- Escena y comparación -----------------------------------------------------------------------

function ControlesEscena() {
  const [camara, ponerCamara, capas, alternarCapa] = useExplorar(
    useShallow((s) => [s.camara, s.ponerCamara, s.capas, s.alternarCapa] as const),
  )
  return (
    <div className="flex items-center gap-1.5">
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        value={camara}
        onValueChange={(v) => v && ponerCamara(v as Camara)}
        aria-label="Vista de la cámara"
      >
        {VISTAS.map((v) => (
          <ToggleGroupItem key={v.valor} value={v.valor} aria-label={v.aria} className="px-2.5 text-xs">
            {v.texto}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="text-xs">
            <Layers />
            Capas
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          <DropdownMenuLabel>Capas de la escena</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {CAPAS.map((c) => (
            <DropdownMenuCheckboxItem
              key={c.clave}
              checked={capas[c.clave]}
              onCheckedChange={() => alternarCapa(c.clave)}
              onSelect={(e) => e.preventDefault()}
            >
              {c.texto}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

function ComparacionAB() {
  const [comparacionA, fijarA, quitarA] = useExplorar(useShallow((s) => [s.comparacionA, s.fijarA, s.quitarA] as const))
  const { invalido } = useDatos()
  if (comparacionA) {
    return (
      <div className="flex items-center gap-1.5">
        <Badge variant="outline" className="cifra">
          A: {comparacionA.escenario} · d {formato.distancia(comparacionA.distancia_m, 1)}
        </Badge>
        <ConAyuda texto="Quitar la comparación con A">
          <Button variant="ghost" size="sm" className="text-xs" onClick={quitarA}>
            <PinOff />
            Quitar A
          </Button>
        </ConAyuda>
      </div>
    )
  }
  return (
    <ConAyuda texto="Fija el estado actual como A; lo que cambies después es B y se compara con A">
      <Button variant="outline" size="sm" className="text-xs" onClick={fijarA} disabled={invalido}>
        <Pin />
        Fijar como A
      </Button>
    </ConAyuda>
  )
}

/** Indicador principal (P6): estado del enlace, el peor entre BER y outage. */
function IndicadorPrincipal() {
  const { punto, invalido, actualizando } = useDatos()
  if (!punto) return <p className="cifra text-xs text-muted-foreground">Calculando…</p>
  const { icono: Icono, texto, texto_color, borde, fondo } = ESTADOS[punto.estado.enlace]
  return (
    <div
      className={cn(
        'flex h-8 items-center gap-2 rounded-lg border px-2.5 transition-opacity duration-150',
        borde, fondo, invalido ? 'opacity-50' : actualizando && 'opacity-80',
      )}
      role="status"
      aria-live="polite"
    >
      <span className={cn('flex items-center gap-1.5 text-sm font-semibold', texto_color)}>
        <Icono className="size-4" aria-hidden />
        Enlace: {texto.toLowerCase()}
      </span>
      <span className="cifra text-xs text-muted-foreground">
        Outage {formato.outage(punto.metricas.outage)} · BER {formato.ber(punto.metricas.ber_media)}
      </span>
    </div>
  )
}

export function BarraExplorar() {
  return (
    <div className="flex h-11 shrink-0 items-center gap-3 border-b px-3">
      <SelectorEscenario />
      <Separator orientation="vertical" className="h-5" />
      <Historial />
      <Separator orientation="vertical" className="h-5" />
      <ControlesEscena />
      <Separator orientation="vertical" className="h-5" />
      <ComparacionAB />
      <div className="ml-auto">
        <IndicadorPrincipal />
      </div>
    </div>
  )
}
