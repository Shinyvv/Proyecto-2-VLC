/**
 * Panel derecho de Explorar: pestañas Enlace y Curvas frente a la distancia.
 * Enlace: KPI con estado e IC, tarjetas de comportamiento junto al dato afectado y un gráfico de
 * detalle a la vez (F3). Con Comparar A/B, cada KPI muestra A y B con la dirección del cambio.
 */

import { ChartLine, Gauge, Maximize2, PanelRightClose, PanelRightOpen, type LucideIcon } from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'

import { Alert, AlertDescription, AlertTitle } from '@/componentes/ui/alert'
import { Button } from '@/componentes/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/componentes/ui/dialog'
import { ScrollArea } from '@/componentes/ui/scroll-area'
import { Separator } from '@/componentes/ui/separator'
import { Skeleton } from '@/componentes/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/componentes/ui/tabs'
import { ToggleGroup, ToggleGroupItem } from '@/componentes/ui/toggle-group'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/componentes/ui/tooltip'
import * as formato from '@/lib/formato'
import { cn } from '@/lib/utils'

import { useExplorar, type Detalle, type PestanaResultados } from './almacen'
import { diferencia } from './comparacion'
import { useCurva } from './consultas'
import { useDatos } from './datos'
import { CurvasDistancia } from './graficos/Curvas'
import { GraficoPerdidas, GraficoRuido, GraficoSnr } from './graficos/Detalle'
import { TarjetaComportamiento, type Comportamiento } from './TarjetaComportamiento'
import { TarjetaKpi } from './TarjetaKpi'

const PESTANAS: { valor: PestanaResultados; texto: string; icono: LucideIcon }[] = [
  { valor: 'enlace', texto: 'Enlace', icono: Gauge },
  { valor: 'curvas', texto: 'Curvas vs distancia', icono: ChartLine },
]

const DETALLES: { valor: Detalle; texto: string }[] = [
  { valor: 'perdidas', texto: 'Pérdidas' },
  { valor: 'ruido', texto: 'Ruido' },
  { valor: 'snr', texto: 'SNR' },
]

const AYUDA = {
  outage: 'Probabilidad de interrupción: fracción de realizaciones con la SNR bajo el umbral γth, con su intervalo de confianza del 95 %. Cumple con 1 % o menos; atención hasta 10 %.',
  ber: 'BER media sobre las realizaciones. Cumple si no supera el objetivo de 10⁻³.',
  snr: 'SNR media en dB sobre las realizaciones que reciben señal, frente al umbral γth que da la BER objetivo.',
  margen: 'SNR nominal (β medio, sin bloqueo) menos el umbral γth. Negativo: el enlace no llega al objetivo ni sin bloqueo.',
  potencia: 'Potencia óptica media recibida en el fotodiodo.',
}

// --- Pestaña Enlace -----------------------------------------------------------------------------

function EsqueletoEnlace() {
  return (
    <div className="grid grid-cols-2 gap-2 p-3" aria-busy="true" aria-label="Calculando el punto">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-[92px] rounded-lg" />
      ))}
      <Skeleton className="col-span-2 h-[72px] rounded-lg" />
      <Skeleton className="col-span-2 mt-2 h-[200px] rounded-lg" />
    </div>
  )
}

function ErrorCalculo({ error }: { error: Error }) {
  return (
    <div className="p-3">
      <Alert variant="destructive">
        <AlertTitle>No se pudo calcular el punto</AlertTitle>
        <AlertDescription className="text-xs">{error.message}</AlertDescription>
      </Alert>
    </div>
  )
}

function PestanaEnlace() {
  const { punto, parametrosPunto, puntoA, dibujados, avisos, geometriaApi, actualizando, errorPunto } = useDatos()
  const [detalle, ponerDetalle] = useExplorar(useShallow((s) => [s.detalle, s.ponerDetalle] as const))

  if (!punto || !parametrosPunto) return errorPunto ? <ErrorCalculo error={errorPunto} /> : <EsqueletoEnlace />

  const m = punto.metricas
  const a = puntoA?.metricas
  const conA = a !== undefined
  const comportamientos = new Set(avisos.map((v) => v.comportamiento).filter((c): c is Comportamiento => !!c))
  const datosComp = {
    p_b: dibujados.p_b,
    i_bg_efectiva_ma: geometriaApi?.i_bg_efectiva_ma ?? null,
    fov_grados: dibujados.fov_grados,
  }
  const tarjeta = (c: Comportamiento) => comportamientos.has(c) && <TarjetaComportamiento tipo={c} datos={datosComp} />

  return (
    <div className={cn('flex flex-col gap-3 p-3 transition-opacity duration-150', actualizando && 'opacity-70')}>
      {errorPunto && <ErrorCalculo error={errorPunto} />}
      <div className="grid grid-cols-2 gap-2" data-presentacion="kpis">
        <TarjetaKpi
          marca="kpi-outage"
          etiqueta="Outage"
          valor={formato.outage(m.outage)}
          detalle={`IC ${formato.intervalo(m.outage_ic_inf, m.outage_ic_sup)}`}
          estado={punto.estado.outage}
          ayuda={AYUDA.outage}
          valorA={conA ? formato.outage(a.outage) : undefined}
          diferencia={conA ? diferencia(a.outage, m.outage, 'menor_es_mejor', { tolerancia: 5e-4 }) : null}
        />
        <TarjetaKpi
          marca="kpi-ber"
          etiqueta="BER media"
          valor={formato.ber(m.ber_media)}
          detalle={`obj. ≤ 10${formato.superindice(-3)}`}
          estado={punto.estado.ber}
          ayuda={AYUDA.ber}
          valorA={conA ? formato.ber(a.ber_media) : undefined}
          diferencia={conA ? diferencia(a.ber_media, m.ber_media, 'menor_es_mejor', { logaritmica: true, tolerancia: 0.01 }) : null}
        />
        {tarjeta('polvo_fijo')}
        {tarjeta('bloqueo')}
        <TarjetaKpi
          etiqueta="SNR media"
          valor={formato.db(m.snr_db_media)}
          detalle={`γth ${formato.db(punto.snr_umbral_db, 2)}`}
          ayuda={AYUDA.snr}
          valorA={conA ? formato.db(a.snr_db_media) : undefined}
          diferencia={conA ? diferencia(a.snr_db_media, m.snr_db_media, 'mayor_es_mejor', { tolerancia: 0.05 }) : null}
        />
        <TarjetaKpi
          etiqueta="Margen nominal"
          valor={formato.db(punto.margen_nominal_db)}
          detalle="sin bloqueo"
          ayuda={AYUDA.margen}
          valorA={conA ? formato.db(puntoA.margen_nominal_db) : undefined}
          diferencia={conA ? diferencia(puntoA.margen_nominal_db, punto.margen_nominal_db, 'mayor_es_mejor', { tolerancia: 0.05 }) : null}
        />
        {tarjeta('fov')}
        <TarjetaKpi
          className="col-span-2"
          etiqueta="Potencia recibida"
          valor={formato.potencia(m.p_r_w_media)}
          detalle={formato.dbm(m.p_r_w_media)}
          ayuda={AYUDA.potencia}
          valorA={conA ? formato.potencia(a.p_r_w_media) : undefined}
          diferencia={conA ? diferencia(a.p_r_w_media, m.p_r_w_media, 'mayor_es_mejor', { logaritmica: true, tolerancia: 0.001 }) : null}
        />
      </div>

      <Separator />

      <div className="flex flex-col gap-2">
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={detalle}
          onValueChange={(v) => v && ponerDetalle(v as Detalle)}
          className="w-full"
          aria-label="Gráfico de detalle"
        >
          {DETALLES.map((d) => (
            <ToggleGroupItem key={d.valor} value={d.valor} className="flex-1 text-xs">
              {d.texto}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {detalle === 'perdidas' && <GraficoPerdidas punto={punto} parametros={parametrosPunto} />}
        {detalle === 'ruido' && <GraficoRuido punto={punto} parametros={parametrosPunto} />}
        {detalle === 'snr' && <GraficoSnr punto={punto} parametros={parametrosPunto} />}
      </div>
    </div>
  )
}

// --- Pestaña Curvas -----------------------------------------------------------------------------

function PestanaCurvas() {
  const { dibujados, punto, parametrosPunto } = useDatos()
  const comparacionA = useExplorar((s) => s.comparacionA)
  const curva = useCurva(dibujados, true)
  const curvaA = useCurva(comparacionA, comparacionA !== null)
  const umbral = punto?.snr_umbral_db

  if (curva.error && !curva.data) {
    return (
      <div className="p-3">
        <Alert variant="destructive">
          <AlertTitle>No se pudieron calcular las curvas</AlertTitle>
          <AlertDescription className="text-xs">{curva.error.message}</AlertDescription>
        </Alert>
      </div>
    )
  }
  if (!curva.data || umbral === undefined) {
    return (
      <div className="flex flex-col gap-2 p-3" aria-busy="true" aria-label="Calculando las curvas">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-[152px] rounded-lg" />
        ))}
      </div>
    )
  }

  // La línea del receptor sigue al punto calculado (no a cada movimiento): las curvas no se
  // vuelven a dibujar en cada fotograma de un arrastre
  const referencia = parametrosPunto ?? dibujados
  const propiedades = {
    curva: curva.data,
    curvaA: comparacionA ? curvaA.data : undefined,
    parametros: referencia,
    distancia: referencia.distancia_m,
    umbralSnrDb: umbral,
  }

  return (
    <div className={cn('flex flex-col gap-1 p-3 transition-opacity duration-150', curva.isFetching && 'opacity-70')}>
      <div className="flex items-center justify-between">
        <p className="text-[11px] leading-4 text-muted-foreground">
          Blanca: receptor{curva.data.distancia_maxima_segura.estado === 'cruce' && ' · verde: d máx. segura'}
        </p>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="ghost" size="xs" className="text-muted-foreground">
              <Maximize2 />
              Ampliar
            </Button>
          </DialogTrigger>
          <DialogContent
            className="sm:max-w-[920px]"
            // Foco en el diálogo, no en el primer botón (abriría su tooltip nada más entrar)
            onOpenAutoFocus={(e) => {
              e.preventDefault()
              ;(e.currentTarget as HTMLElement).focus()
            }}
          >
            <DialogHeader>
              <DialogTitle>Curvas frente a la distancia</DialogTitle>
              <DialogDescription>
                Mismos parámetros que el punto actual, con la distancia recorriendo de 4 a 10.77 m.
              </DialogDescription>
            </DialogHeader>
            <CurvasDistancia {...propiedades} altura="h-[150px]" />
          </DialogContent>
        </Dialog>
      </div>
      <CurvasDistancia {...propiedades} />
    </div>
  )
}

// --- Panel --------------------------------------------------------------------------------------

export function PanelResultados() {
  const [pestana, ponerPestana, plegado, plegar] = useExplorar(
    useShallow((s) => [s.pestana, s.ponerPestana, s.derechoPlegado, s.plegarDerecho] as const),
  )

  if (plegado) {
    return (
      <aside className="flex w-10 shrink-0 flex-col items-center gap-1 border-l py-2" aria-label="Resultados (plegados)">
        <Button variant="ghost" size="icon-sm" onClick={() => plegar(false)} aria-label="Desplegar los resultados">
          <PanelRightOpen />
        </Button>
        <Separator className="my-1 w-6" />
        {PESTANAS.map(({ valor, texto, icono: Icono }) => (
          <Tooltip key={valor}>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={texto}
                onClick={() => {
                  ponerPestana(valor)
                  plegar(false)
                }}
              >
                <Icono />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="left">{texto}</TooltipContent>
          </Tooltip>
        ))}
      </aside>
    )
  }

  return (
    <aside className="flex w-[340px] shrink-0 flex-col border-l" aria-label="Resultados">
      <Tabs
        value={pestana}
        onValueChange={(v) => ponerPestana(v as PestanaResultados)}
        className="flex min-h-0 flex-1 flex-col gap-0"
      >
        <div className="flex h-9 shrink-0 items-center gap-1 border-b pr-2 pl-1">
          <Button variant="ghost" size="icon-xs" onClick={() => plegar(true)} aria-label="Plegar los resultados">
            <PanelRightClose />
          </Button>
          <TabsList className="h-7">
            {PESTANAS.map((p) => (
              <TabsTrigger key={p.valor} value={p.valor} className="px-2 text-xs">
                {p.texto}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value="enlace" className="min-h-0 flex-1">
          <ScrollArea className="h-full">
            <PestanaEnlace />
          </ScrollArea>
        </TabsContent>
        <TabsContent value="curvas" className="min-h-0 flex-1">
          <ScrollArea className="h-full">
            <PestanaCurvas />
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </aside>
  )
}
