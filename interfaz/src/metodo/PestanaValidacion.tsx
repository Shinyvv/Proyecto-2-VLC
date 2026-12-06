/**
 * Validación Monte Carlo (fase 1, 4.5): curva Q(√SNR) continua y puntos Monte Carlo bit a bit con
 * barras de Wilson (IC 95 %), veredicto y tabla detallada plegable. Abre con el precalculado
 * (semilla 42); con otros bits ya precalculados o con otra semilla se recalcula con progreso.
 */

import { ChevronDown, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { CartesianGrid, ComposedChart, ErrorBar, Line, Scatter, XAxis, YAxis } from 'recharts'

import { CajaTooltip, MarcoGrafico } from '@/componentes/graficos/comun'
import { EJE, marcaPotencia, REJILLA } from '@/componentes/graficos/ejes'
import { BarraRecalculo } from '@/componentes/trabajos/BarraRecalculo'
import { Alert, AlertDescription } from '@/componentes/ui/alert'
import { Button } from '@/componentes/ui/button'
import { Card, CardContent } from '@/componentes/ui/card'
import { ChartContainer } from '@/componentes/ui/chart'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/componentes/ui/collapsible'
import { Input } from '@/componentes/ui/input'
import { Label } from '@/componentes/ui/label'
import { Skeleton } from '@/componentes/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/componentes/ui/table'
import { ToggleGroup, ToggleGroupItem } from '@/componentes/ui/toggle-group'
import { claveResultado, elegirResultado, useCurvaAnalitica, useResultados, useValidacionMc } from '@/experimentos/resultados'
import { SEMILLA_MAX } from '@/explorar/parametros'
import { descargarArchivo } from '@/lib/descargas'
import * as formato from '@/lib/formato'
import { cn } from '@/lib/utils'
import { series } from '@/tema/tokens'
import { useRecalculo } from '@/trabajos/useRecalculo'

import { useMetodo } from './estado'
import { decadas, MIN_ERRORES, OPCIONES_BITS, puntosValidacion, rangoSnr, SEMILLA_PRECALCULO, veredicto, type PuntoValidacion, type Veredicto } from './validacion'

const COLOR_CURVA = series['chart-1']
const COLOR_MC = series['chart-2']
const ALTO_GRAFICO = 'h-[300px]'

const textoBits = (bits: number) => OPCIONES_BITS.find((o) => o.valor === bits)?.texto ?? String(bits)
const cientifica = (v: number) => formato.potenciaDiez(v, 2)

/** Semilla editable: se aplica al salir del campo o con Intro (como en Explorar). */
function CampoSemilla({ semilla, alCambiar, deshabilitado }: { semilla: number; alCambiar: (s: number) => void; deshabilitado: boolean }) {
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
    <div className="flex items-center gap-2">
      <Label htmlFor="semilla-mc" className="text-xs text-muted-foreground">
        Semilla
      </Label>
      <Input
        id="semilla-mc"
        inputMode="numeric"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={confirmar}
        onKeyDown={(e) => e.key === 'Enter' && confirmar()}
        aria-invalid={!valido}
        disabled={deshabilitado}
        className="cifra h-7 w-[104px] text-xs"
      />
      {!valido && <span className="text-xs text-no-cumple">Entero entre 0 y {SEMILLA_MAX}</span>}
    </div>
  )
}

/**
 * Tooltip de un punto Monte Carlo (propio: el de Recharts toma el índice de la primera serie cuando
 * cada serie trae sus datos, y la curva y los puntos no comparten abscisas).
 */
function TooltipPunto({ p, x, y }: { p: PuntoValidacion; x: number; y: number }) {
  return (
    <div className="pointer-events-none absolute z-10 w-max" style={{ left: x, top: y, transform: `translate(${x > 420 ? 'calc(-100% - 14px)' : '14px'}, -50%)` }}>
      <CajaTooltip
        titulo={`β = ${formato.beta(p.beta, 3)} · SNR = ${formato.numero(p.snrDb, 2)} dB`}
        filas={[
          { nombre: 'BER Monte Carlo', valor: cientifica(p.berMc), color: COLOR_MC },
          { nombre: 'IC 95 %', valor: `[${cientifica(p.icInf)}, ${cientifica(p.icSup)}]` },
          { nombre: 'BER semianalítica', valor: cientifica(p.berAnalitica), color: COLOR_CURVA },
          { nombre: 'Errores', valor: String(p.errores) },
          { nombre: 'Dentro del IC', valor: p.dentro ? 'sí' : 'no' },
        ]}
      />
    </div>
  )
}

function GraficoValidacion({ puntos, alDescargarCsv }: { puntos: PuntoValidacion[]; alDescargarCsv?: () => Promise<void> }) {
  const [activo, setActivo] = useState<{ p: PuntoValidacion; x: number; y: number } | null>(null)
  const rango = rangoSnr(puntos)
  const curva = useCurvaAnalitica(rango?.[0] ?? null, rango?.[1] ?? null)
  const datosCurva = (curva.data ?? []).map((p) => ({ snr: p.snr_db, ber: p.ber }))
  const conErrores = puntos.filter((p) => p.errores > 0)
  const datosMc = conErrores.map((p) => ({ snr: p.snrDb, berMc: p.berMc, error: [p.berMc - p.icInf, p.icSup - p.berMc], punto: p }))
  const { dominio, marcas } = decadas([...conErrores.flatMap((p) => [p.icInf, p.icSup]), ...datosCurva.map((p) => p.ber)])

  return (
    <MarcoGrafico titulo="BER frente a SNR eléctrica" nombrePng="validacion_mc.png" alDescargarCsv={alDescargarCsv}>
      <div className="relative">
        <ChartContainer config={{}} className={cn(ALTO_GRAFICO, 'aspect-auto w-full')}>
          <ComposedChart margin={{ left: 0, right: 12, top: 8, bottom: 4 }}>
            <CartesianGrid {...REJILLA} />
            <XAxis
              {...EJE}
              type="number"
              dataKey="snr"
              domain={rango ?? ['auto', 'auto']}
              allowDecimals={false}
              tickFormatter={(v: number) => formato.numero(v, 0)}
              label={{ value: 'SNR eléctrica (dB)', position: 'insideBottom', offset: -2, fill: 'var(--muted-foreground)', fontSize: 11 }}
              height={34}
            />
            <YAxis {...EJE} type="number" scale="log" domain={dominio} ticks={marcas} interval={0} tickFormatter={marcaPotencia} allowDataOverflow width={40} />
            <Line data={datosCurva} dataKey="ber" name="BER semianalítica" stroke={COLOR_CURVA} strokeWidth={2} dot={false} activeDot={false} isAnimationActive={false} />
            <Scatter
              data={datosMc}
              dataKey="berMc"
              name="Monte Carlo"
              fill={COLOR_MC}
              shape="diamond"
              isAnimationActive={false}
              onMouseEnter={(d: { cx?: number; cy?: number; payload?: { punto?: PuntoValidacion } }) =>
                d.payload?.punto && setActivo({ p: d.payload.punto, x: d.cx ?? 0, y: d.cy ?? 0 })
              }
              onMouseLeave={() => setActivo(null)}
            >
              <ErrorBar dataKey="error" direction="y" width={6} strokeWidth={1.5} stroke={COLOR_MC} />
            </Scatter>
          </ComposedChart>
        </ChartContainer>
        {activo && <TooltipPunto {...activo} />}
      </div>
      <p className="flex items-center gap-4 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-full" style={{ background: COLOR_CURVA }} aria-hidden />
          BER semianalítica Q(√SNR)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2 rotate-45" style={{ background: COLOR_MC }} aria-hidden />
          Monte Carlo bit a bit (IC 95 % Wilson)
        </span>
        {conErrores.length < puntos.length && <span>Los puntos sin errores no se dibujan (escala log).</span>}
      </p>
    </MarcoGrafico>
  )
}

function TarjetaVeredicto({ v }: { v: Veredicto }) {
  const Icono = v.correcto ? CircleCheck : TriangleAlert
  const fuera = v.total - v.dentro
  return (
    <Card className="gap-2 py-4" data-presentacion="veredicto">
      <CardContent className="flex flex-col gap-2 px-4">
        <p className={cn('veredicto-titulo flex items-center gap-2 text-lg leading-6 font-semibold', v.correcto ? 'text-cumple' : 'text-atencion')}>
          <Icono className="size-5 shrink-0" aria-hidden />
          <span>
            {v.dentro} de {v.total} puntos dentro del IC 95 %
          </span>
        </p>
        <p className="text-xs leading-4 text-muted-foreground">
          Cuenta los puntos en que la BER semianalítica cae dentro del intervalo de Wilson del Monte Carlo. Se espera alrededor
          del 95 %: un punto fuera es normal.
        </p>
        <p className="text-xs leading-4 text-muted-foreground">
          {v.correcto
            ? fuera === 0
              ? 'Todos dentro: el detector OOK simulado bit a bit reproduce la BER semianalítica.'
              : 'Uno fuera, dentro de lo esperable por azar.'
            : `${fuera} fuera: con ${v.total} puntos, que dos o más queden fuera por azar ocurre ${formato.numero(100 * v.pDosOMas, 1)} % de las veces. Prueba con más bits u otra semilla.`}
        </p>
        <p className="cifra text-xs text-muted-foreground">Mínimo de errores por punto: {v.minErrores}</p>
        {v.conPocosErrores > 0 && (
          <p className="flex items-start gap-1.5 text-xs leading-4 text-atencion" role="status">
            <TriangleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
            {v.conPocosErrores} {v.conPocosErrores === 1 ? 'punto tiene' : 'puntos tienen'} menos de {MIN_ERRORES} errores: su IC es ancho. Aumenta los bits por punto.
          </p>
        )}
        <p className="mt-1 text-[11px] leading-4 text-texto-tenue">
          Criterio: como mucho un punto fuera. Con IC del 95 % y {v.total} puntos, dos o más fuera tiene una probabilidad del{' '}
          {formato.numero(100 * v.pDosOMas, 1)} %.
        </p>
      </CardContent>
    </Card>
  )
}

function TablaDetalle({ puntos }: { puntos: PuntoValidacion[] }) {
  return (
    <Table className="text-xs">
      <TableHeader>
        <TableRow>
          <TableHead>β (m⁻¹)</TableHead>
          <TableHead className="text-right">SNR (dB)</TableHead>
          <TableHead className="text-right">BER semianalítica</TableHead>
          <TableHead className="text-right">BER Monte Carlo</TableHead>
          <TableHead className="text-right">IC 95 % inf.</TableHead>
          <TableHead className="text-right">IC 95 % sup.</TableHead>
          <TableHead className="text-right">Errores</TableHead>
          <TableHead>Dentro del IC</TableHead>
          <TableHead>Errores suficientes</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody className="cifra">
        {puntos.map((p) => (
          <TableRow key={p.beta}>
            <TableCell>{formato.numero(p.beta, 3)}</TableCell>
            <TableCell className="text-right">{formato.numero(p.snrDb, 2)}</TableCell>
            <TableCell className="text-right">{cientifica(p.berAnalitica)}</TableCell>
            <TableCell className="text-right">{cientifica(p.berMc)}</TableCell>
            <TableCell className="text-right">{cientifica(p.icInf)}</TableCell>
            <TableCell className="text-right">{cientifica(p.icSup)}</TableCell>
            <TableCell className="text-right">{p.errores}</TableCell>
            <TableCell>
              <SiNo valor={p.dentro} />
            </TableCell>
            <TableCell>
              <SiNo valor={p.suficientes} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function SiNo({ valor }: { valor: boolean }) {
  const Icono = valor ? CircleCheck : TriangleAlert
  return (
    <span className={cn('inline-flex items-center gap-1 font-sans', valor ? 'text-cumple' : 'text-atencion')}>
      <Icono className="size-3.5" aria-hidden />
      {valor ? 'Sí' : 'No'}
    </span>
  )
}

export function PestanaValidacion() {
  const { bits, semilla, poner } = useMetodo()
  const [tablaAbierta, setTablaAbierta] = useState(false)
  const pre = useValidacionMc(bits)
  const clave = claveResultado('validacion', bits, semilla)
  const recalculado = useResultados((s) => s.recalculados[clave])
  const guardar = useResultados((s) => s.guardar)
  const recalculo = useRecalculo()

  const elegido = elegirResultado(pre.data, recalculado, pre.data?.semilla === semilla)
  const resultado = elegido?.resultado
  const puntos = resultado ? puntosValidacion(resultado.filas) : []
  const v = veredicto(puntos)
  const primera = resultado?.filas[0]

  const recalcular = () =>
    void recalculo.lanzar([{ tipo: 'validacion', bits, semilla }], ([r]) => guardar(clave, r))

  const descargarCsv = resultado?.archivo_csv
    ? () => descargarArchivo(resultado.archivo_csv!, `validacion_mc_${bits}bits_semilla${resultado.semilla}.csv`)
    : undefined

  const origen = elegido
    ? `${elegido.origen} · ${textoBits(bits)} bits por punto · semilla ${elegido.resultado.semilla}` +
      (elegido.origen === 'recalculado' && elegido.resultado.segundos !== null && elegido.resultado.segundos !== undefined ? ` · ${formato.numero(elegido.resultado.segundos, 1)} s` : '')
    : 'cargando el precalculado'

  return (
    <div className="flex flex-col gap-2">
      <BarraRecalculo
        className="border-b border-border pb-1.5"
        controles={
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Label className="text-xs text-muted-foreground">Bits por punto</Label>
              <ToggleGroup
                type="single"
                size="sm"
                variant="outline"
                value={String(bits)}
                onValueChange={(b) => b && poner({ bits: Number(b) })}
                disabled={recalculo.enCurso}
                aria-label="Bits por punto"
              >
                {OPCIONES_BITS.map((o) => (
                  <ToggleGroupItem key={o.valor} value={String(o.valor)} className="cifra px-2.5 text-xs">
                    {o.texto}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
            <CampoSemilla semilla={semilla} alCambiar={(s) => poner({ semilla: s })} deshabilitado={recalculo.enCurso} />
          </div>
        }
        origen={origen}
        aviso={elegido && !elegido.coincide ? `Se ve el precalculado (semilla ${SEMILLA_PRECALCULO}): pulsa Recalcular para usar la semilla ${semilla}.` : null}
        estado={recalculo.estado}
        enCurso={recalculo.enCurso}
        estimacionS={pre.data?.segundos ?? null}
        alRecalcular={recalcular}
        alCancelar={recalculo.cancelar}
      />

      <Alert className="border-borde-fuerte py-2">
        <Info aria-hidden />
        <AlertDescription className="text-xs leading-4 text-muted-foreground">
          <span className="font-medium text-foreground">Valida la implementación del detector OOK, no el modelo físico del canal.</span>{' '}
          Comparte el supuesto de ruido gaussiano.
          {primera &&
            ` Usa su propia configuración: escenario E1 (d = ${formato.distancia(primera.distancia_m, 0)}, FOV ${formato.angulo(primera.fov_grados, 0)}) con polvo fijo, ` +
              `β de ${formato.numero(puntos[0]?.beta ?? 0, 3)} a ${formato.beta(puntos[puntos.length - 1]?.beta, 2)} (${puntos.length} puntos), una realización por punto. Los ajustes de Explorar no se aplican.`}
        </AlertDescription>
      </Alert>

      {resultado ? (
        <div className={cn('grid grid-cols-[1fr_340px] items-start gap-4 transition-opacity duration-150', recalculo.enCurso && 'opacity-60')}>
          <GraficoValidacion puntos={puntos} alDescargarCsv={descargarCsv} />
          <TarjetaVeredicto v={v} />
        </div>
      ) : pre.error ? (
        <p className="text-muted-foreground" role="alert">
          No se pudo cargar la validación precalculada: {pre.error.message}
        </p>
      ) : (
        <div className="grid grid-cols-[1fr_340px] gap-4" aria-busy="true" aria-label="Cargando la validación">
          <Skeleton className="h-[340px] rounded-lg" />
          <Skeleton className="h-[220px] rounded-lg" />
        </div>
      )}

      {puntos.length > 0 && (
        <Collapsible open={tablaAbierta} onOpenChange={setTablaAbierta}>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="-ml-2 h-7 text-muted-foreground">
              <ChevronDown className={cn('transition-transform', tablaAbierta && 'rotate-180')} aria-hidden />
              Tabla detallada
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-1">
            <TablaDetalle puntos={puntos} />
          </CollapsibleContent>
        </Collapsible>
      )}
    </div>
  )
}
