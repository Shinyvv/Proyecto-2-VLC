import { CloudFog, Cpu, Dices, Download, MapPin, PanelLeftClose, PanelLeftOpen, type LucideIcon } from 'lucide-react'
import { useId, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/componentes/ui/accordion'
import { Button } from '@/componentes/ui/button'
import { Input } from '@/componentes/ui/input'
import { ScrollArea } from '@/componentes/ui/scroll-area'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/componentes/ui/select'
import { Separator } from '@/componentes/ui/separator'
import { ToggleGroup, ToggleGroupItem } from '@/componentes/ui/toggle-group'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/componentes/ui/tooltip'
import { descargarDesdeApi } from '@/lib/descargas'
import * as formato from '@/lib/formato'
import { cn } from '@/lib/utils'

import { useExplorar } from '../almacen'
import { useDatos } from '../datos'
import {
  alPaso, desplazamientoDe, MODELOS_POLVO, OPCIONES_REALIZACIONES, RANGOS, SEMILLA_MAX, type ModeloPolvo,
} from '../parametros'
import { AvisosCampo } from './AvisosCampo'
import { resumenAvisos } from './avisos'
import { ControlBeta } from './ControlBeta'
import { ControlDeslizante, EtiquetaControl } from './ControlDeslizante'

// Textos de ayuda de la app Streamlit anterior (app/components/sidebar.py, en el historial de git)
const AYUDA = {
  modelo: 'Fijo: β constante en todas las realizaciones (el outage solo vale 0 o 1). Lognormal: β fluctúa alrededor de su media con dispersión σ_ln. Beta: β = β_máx · U, con U ~ Beta(α, b); la media la fija β_máx.',
  sigma: 'Desviación típica del logaritmo de β (modo lognormal). 0.35 es el valor de E1, E5 y E6.',
  betaMax: 'Valor máximo de β en el modo Beta (la media es β_máx·α/(α+b)).',
  pb: 'Probabilidad de que un obstáculo móvil (AGV, grúa, persona) corte la línea de vista en una realización. Durante el bloqueo la potencia recibida es 0.',
  ta: 'Temperatura ambiente. Sube la temperatura de unión del LED (T_j = T_a + R_th·P_disip), baja su potencia óptica y aumenta el ruido térmico del receptor.',
  d: 'Distancia en línea recta LED–fotodetector. El mínimo es la separación vertical (techo − altura del receptor). También puedes arrastrar el receptor en la escena.',
  fov: 'Campo de visión (semiángulo) del fotodetector. Un FOV mayor acepta rayos más inclinados, pero reduce la ganancia del concentrador y, con el escalado activo, aumenta la luz ambiental I_bg.',
  pt: 'Potencia óptica promedio del LED a 25 °C (P_t,25).',
  ibg: 'Fotocorriente de luz ambiental de referencia (para FOV = 60°). Genera ruido shot.',
  realizaciones: 'Número de realizaciones aleatorias del entorno por punto (polvo, bloqueo). Más realizaciones = intervalos de confianza más estrechos, pero cálculo más lento.',
  semilla: 'Semilla del generador aleatorio: con la misma semilla los resultados son reproducibles.',
}

type Grupo = 'entorno' | 'posicion' | 'hardware' | 'simulacion'

const GRUPOS: { clave: Grupo; texto: string; icono: LucideIcon }[] = [
  { clave: 'entorno', texto: 'Entorno', icono: CloudFog },
  { clave: 'posicion', texto: 'Posición', icono: MapPin },
  { clave: 'hardware', texto: 'Hardware', icono: Cpu },
  { clave: 'simulacion', texto: 'Simulación', icono: Dices },
]

function Subtitulo({ children }: { children: string }) {
  return <p className="etiqueta-bloque mt-1">{children}</p>
}

export function PanelControles() {
  const { parametros: p, avisos, errores, geometria, geometriaApi } = useDatos()
  const { cambiar, izquierdoPlegado, plegarIzquierdo } = useExplorar(
    useShallow((s) => ({ cambiar: s.cambiar, izquierdoPlegado: s.izquierdoPlegado, plegarIzquierdo: s.plegarIzquierdo })),
  )
  const [abiertos, setAbiertos] = useState<string[]>(['entorno'])
  const idSemilla = useId()
  const idRealizaciones = useId()

  if (izquierdoPlegado) {
    return (
      <aside className="flex w-10 shrink-0 flex-col items-center gap-1 border-r py-2" aria-label="Controles (plegados)">
        <Button variant="ghost" size="icon-sm" onClick={() => plegarIzquierdo(false)} aria-label="Desplegar los controles">
          <PanelLeftOpen />
        </Button>
        <Separator className="my-1 w-6" />
        {GRUPOS.map(({ clave, texto, icono: Icono }) => (
          <Tooltip key={clave}>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={texto}
                onClick={() => {
                  setAbiertos([clave])
                  plegarIzquierdo(false)
                }}
              >
                <Icono />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">{texto}</TooltipContent>
          </Tooltip>
        ))}
      </aside>
    )
  }

  const x = desplazamientoDe(p.distancia_m)
  const conErrores = errores.length > 0

  return (
    <aside className="flex w-[260px] shrink-0 flex-col border-r" aria-label="Controles">
      <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b pr-1 pl-3">
        <p className={cn('cifra truncate text-xs', conErrores ? 'text-no-cumple' : 'text-muted-foreground')}>
          {resumenAvisos(avisos)}
        </p>
        <Button variant="ghost" size="icon-xs" onClick={() => plegarIzquierdo(true)} aria-label="Plegar los controles">
          <PanelLeftClose />
        </Button>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <Accordion type="multiple" value={abiertos} onValueChange={setAbiertos} className="px-3">
          <AccordionItem value="entorno">
            <AccordionTrigger className="py-2.5">Entorno</AccordionTrigger>
            <AccordionContent className="flex flex-col gap-3 pb-3">
              <Subtitulo>Polvo</Subtitulo>
              <div className="flex flex-col gap-1.5">
                <EtiquetaControl id="modelo-polvo" etiqueta="Modelo de polvo" ayuda={AYUDA.modelo} />
                <ToggleGroup
                  id="modelo-polvo"
                  type="single"
                  variant="outline"
                  size="sm"
                  value={p.modelo_polvo}
                  onValueChange={(v) => v && cambiar({ modelo_polvo: v as ModeloPolvo })}
                  className="w-full"
                  aria-label="Modelo de polvo"
                >
                  {MODELOS_POLVO.map((m) => (
                    <ToggleGroupItem key={m.valor} value={m.valor} className="flex-1 text-xs">
                      {m.texto}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
                <AvisosCampo avisos={avisos} campos={['modelo_polvo']} />
              </div>

              {p.modelo_polvo === 'beta' ? (
                <ControlDeslizante
                  campo="beta_max_por_m"
                  etiqueta="β máximo (m⁻¹)"
                  ayuda={AYUDA.betaMax}
                  valor={p.beta_max_por_m}
                  {...rango(RANGOS.beta_max_por_m)}
                  lectura={formato.numero(p.beta_max_por_m, 2)}
                  alCambiar={(v) => cambiar({ beta_max_por_m: alPaso(v, RANGOS.beta_max_por_m.paso) })}
                  avisos={avisos}
                  nota={geometriaApi && `Media resultante: β̄ = ${formato.beta(geometriaApi.beta_nominal_por_m, 3)}`}
                />
              ) : (
                <ControlBeta beta={p.beta_por_m} avisos={avisos} />
              )}

              {p.modelo_polvo === 'lognormal' && (
                <ControlDeslizante
                  campo="sigma_ln"
                  etiqueta="σ_ln (dispersión)"
                  ayuda={AYUDA.sigma}
                  valor={p.sigma_ln}
                  {...rango(RANGOS.sigma_ln)}
                  lectura={formato.numero(p.sigma_ln, 2)}
                  alCambiar={(v) => cambiar({ sigma_ln: alPaso(v, RANGOS.sigma_ln.paso) })}
                  avisos={avisos}
                />
              )}

              <Subtitulo>Bloqueo</Subtitulo>
              <ControlDeslizante
                campo="p_b"
                etiqueta="p_b · probabilidad de bloqueo"
                ayuda={AYUDA.pb}
                valor={p.p_b}
                {...rango(RANGOS.p_b)}
                lectura={formato.numero(p.p_b, 2)}
                alCambiar={(v) => cambiar({ p_b: alPaso(v, RANGOS.p_b.paso) })}
                avisos={avisos}
              />

              <Subtitulo>Temperatura</Subtitulo>
              <ControlDeslizante
                campo="t_a_c"
                etiqueta="T_a · temperatura ambiente"
                ayuda={AYUDA.ta}
                valor={p.t_a_c}
                {...rango(RANGOS.t_a_c)}
                lectura={formato.temperatura(p.t_a_c)}
                alCambiar={(v) => cambiar({ t_a_c: alPaso(v, RANGOS.t_a_c.paso) })}
                avisos={avisos}
                nota={`T_j = ${formato.temperatura(geometriaApi?.t_j_c ?? p.t_a_c + 60)}`}
              />
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="posicion">
            <AccordionTrigger className="py-2.5">Posición</AccordionTrigger>
            <AccordionContent className="flex flex-col gap-3 pb-3">
              <ControlDeslizante
                campo="distancia_m"
                etiqueta="d · distancia LED–PD"
                ayuda={AYUDA.d}
                valor={p.distancia_m}
                {...rango(RANGOS.distancia_m)}
                lectura={formato.distancia(p.distancia_m)}
                alCambiar={(v) => cambiar({ distancia_m: alPaso(v, RANGOS.distancia_m.paso) })}
                avisos={avisos}
                nota={`x = ${formato.distancia(x)} · ψ = ${formato.angulo(geometria.psi_grados)}`}
              />
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="hardware" data-oculto-en-presentacion>
            <AccordionTrigger className="py-2.5">Hardware</AccordionTrigger>
            <AccordionContent className="flex flex-col gap-3 pb-3">
              <ControlDeslizante
                campo="fov_grados"
                etiqueta="FOV del receptor"
                ayuda={AYUDA.fov}
                valor={p.fov_grados}
                {...rango(RANGOS.fov_grados)}
                lectura={formato.angulo(p.fov_grados, 0)}
                alCambiar={(v) => cambiar({ fov_grados: alPaso(v, RANGOS.fov_grados.paso) })}
                avisos={avisos}
              />
              <ControlDeslizante
                campo="p_t_w"
                etiqueta="P_t · potencia óptica del LED"
                ayuda={AYUDA.pt}
                valor={p.p_t_w}
                {...rango(RANGOS.p_t_w)}
                lectura={formato.conUnidad(p.p_t_w, 'W', 1)}
                alCambiar={(v) => cambiar({ p_t_w: alPaso(v, RANGOS.p_t_w.paso) })}
                avisos={avisos}
              />
              <ControlDeslizante
                campo="i_bg_ma"
                etiqueta="I_bg · corriente de fondo"
                ayuda={AYUDA.ibg}
                valor={p.i_bg_ma}
                {...rango(RANGOS.i_bg_ma)}
                lectura={formato.conUnidad(p.i_bg_ma, 'mA', 1)}
                alCambiar={(v) => cambiar({ i_bg_ma: alPaso(v, RANGOS.i_bg_ma.paso) })}
                avisos={avisos}
                nota={geometriaApi && `I_bg efectiva ${formato.conUnidad(geometriaApi.i_bg_efectiva_ma, 'mA', 2)}`}
              />
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="simulacion" className="border-b-0" data-oculto-en-presentacion>
            <AccordionTrigger className="py-2.5">Simulación</AccordionTrigger>
            <AccordionContent className="flex flex-col gap-3 pb-3">
              <div className="flex flex-col gap-1.5">
                <EtiquetaControl id={idRealizaciones} etiqueta="Realizaciones por punto" ayuda={AYUDA.realizaciones} />
                <Select value={String(p.realizaciones)} onValueChange={(v) => cambiar({ realizaciones: Number(v) })}>
                  <SelectTrigger id={idRealizaciones} size="sm" className="cifra w-full text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {OPCIONES_REALIZACIONES.map((n) => (
                      <SelectItem key={n} value={String(n)} className="cifra text-xs">
                        {n}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <AvisosCampo avisos={avisos} campos={['realizaciones']} />
              </div>
              <CampoSemilla id={idSemilla} semilla={p.semilla} alCambiar={(semilla) => cambiar({ semilla })} />
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </ScrollArea>

      <div className="shrink-0 border-t p-2">
        <Button
          variant="secondary"
          size="sm"
          className="w-full"
          disabled={conErrores}
          onClick={() => void descargarDesdeApi('/api/configuracion/exportar', p, `configuracion_${p.escenario.toLowerCase()}.yaml`)}
        >
          <Download aria-hidden />
          Exportar configuración (YAML)
        </Button>
      </div>
    </aside>
  )
}

function rango(r: { min: number; max: number; paso: number }) {
  return { min: r.min, max: r.max, paso: r.paso }
}

function CampoSemilla({ id, semilla, alCambiar }: { id: string; semilla: number; alCambiar: (s: number) => void }) {
  const [texto, setTexto] = useState(String(semilla))
  const [visto, setVisto] = useState(semilla)
  if (visto !== semilla) {
    setVisto(semilla)
    setTexto(String(semilla))
  }
  const valido = /^\d+$/.test(texto) && Number(texto) <= SEMILLA_MAX
  const confirmar = () => {
    if (valido) alCambiar(Number(texto))
  }
  return (
    <div className="flex flex-col gap-1.5">
      <EtiquetaControl id={id} etiqueta="Semilla" ayuda={AYUDA.semilla} />
      <Input
        id={id}
        inputMode="numeric"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={confirmar}
        onKeyDown={(e) => e.key === 'Enter' && confirmar()}
        aria-invalid={!valido}
        className="cifra h-7 text-xs"
      />
      {!valido && (
        <p className="text-xs leading-4 text-no-cumple">Debe ser un entero entre 0 y {SEMILLA_MAX}.</p>
      )}
    </div>
  )
}
