/**
 * Vista de un experimento (fase 1, 4.4): cabecera con su factor, aviso de alcance, configuración
 * en insignias, barra con sus controles propios (modo de polvo y realizaciones) y Recalcular, y
 * los gráficos. Abre con el resultado precalculado; lo recalculado se guarda durante la sesión.
 */

import { ArrowLeft, ArrowRight, Map as IconoMapa, SquareArrowOutUpRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'

import type { Esquemas } from '@/api/cliente'
import { AlertaAlcance } from '@/componentes/estado/AlertaAlcance'
import { BarraRecalculo } from '@/componentes/trabajos/BarraRecalculo'
import { Badge } from '@/componentes/ui/badge'
import { Button } from '@/componentes/ui/button'
import { Card, CardContent } from '@/componentes/ui/card'
import { Label } from '@/componentes/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/componentes/ui/select'
import { Skeleton } from '@/componentes/ui/skeleton'
import { ToggleGroup, ToggleGroupItem } from '@/componentes/ui/toggle-group'
import { useCargaEscenario } from '@/explorar/cargaEscenario'
import { DialogoCargaEscenario } from '@/explorar/DialogoCargaEscenario'
import { descargarArchivo } from '@/lib/descargas'
import { colorFactor, ETIQUETA_FACTOR } from '@/lib/factores'
import * as formato from '@/lib/formato'
import { cn } from '@/lib/utils'
import { estimarSegundos } from '@/trabajos/progreso'
import { useRecalculo } from '@/trabajos/useRecalculo'

import { insigniasExperimento, modosDe, MODOS_VISTA, rotuloClave } from './catalogo'
import {
  claveResultado, elegirResultado, OPCIONES_REALIZACIONES_BARRIDO, SEMILLA_EXPERIMENTOS, usePrecalculo, useResultados,
  type ModoBarrido, type ModoVista, type ResultadoElegido,
} from './resultados'
import { VistaE6 } from './vistas/VistaE6'
import { VistaE1, VistaE2, VistaE3, VistaE4, VistaWifi, type PropsVista } from './vistas/VistasBarrido'

type InfoExperimento = Esquemas['ExperimentoInfo']

const VISTAS: Record<string, (p: PropsVista) => ReactNode> = {
  E1: VistaE1,
  E2: VistaE2,
  E3: VistaE3,
  E4: VistaE4,
  E6: VistaE6,
  WIFI: VistaWifi,
}

function textoOrigen(elegidos: ResultadoElegido[]): string {
  const r = elegidos[0]
  if (!r) return ''
  const n = r.resultado.realizaciones
  const base = `${r.origen} · ${n ?? '?'} realizaciones · semilla ${r.resultado.semilla}`
  return r.origen === 'recalculado' && r.resultado.segundos !== null ? `${base} · ${formato.numero(r.resultado.segundos ?? 0, 1)} s` : base
}

export function Volver() {
  return (
    <Button asChild variant="ghost" size="sm" className="-ml-2 h-7 text-muted-foreground">
      <Link to="/experimentos">
        <ArrowLeft aria-hidden />
        Experimentos
      </Link>
    </Button>
  )
}

function Cabecera({ info }: { info: InfoExperimento }) {
  return (
    <header className="flex flex-col gap-0.5">
      <div className="flex items-center gap-2">
        <Volver />
        <span className="h-3 w-0.5 rounded-full" style={{ background: colorFactor(info.factor) }} aria-hidden />
        <p className="etiqueta-bloque">
          {ETIQUETA_FACTOR[info.factor] ?? info.factor} · {rotuloClave(info.clave)}
        </p>
      </div>
      <div className="flex items-baseline gap-3">
        <h1 className="text-xl leading-7 font-semibold">{info.titulo}</h1>
        <p className="truncate text-muted-foreground">{info.frase}</p>
      </div>
    </header>
  )
}

/** E5 vive en Región operativa: aquí solo se enlaza (prompt, 6.4). */
function VistaE5() {
  return (
    <Card className="max-w-xl py-4">
      <CardContent className="flex flex-col items-start gap-3 px-4">
        <p className="flex items-center gap-2 font-semibold">
          <IconoMapa className="size-4" aria-hidden />
          El mapa β × d está en Región operativa
        </p>
        <p className="text-muted-foreground">
          Allí se dibujan los mapas de log₁₀ BER y de outage con la frontera BER = 10⁻³, se marca el punto de Explorar,
          se elige polvo lognormal o fijo y se puede recalcular el mapa, también para tu escenario.
        </p>
        <Button asChild size="sm">
          <Link to="/region">
            Abrir Región operativa
            <ArrowRight aria-hidden />
          </Link>
        </Button>
      </CardContent>
    </Card>
  )
}

export function VistaExperimento({ info }: { info: InfoExperimento }) {
  const navegar = useNavigate()
  const carga = useCargaEscenario()
  const seleccion = useResultados((s) => s.selecciones[info.clave])
  const seleccionar = useResultados((s) => s.seleccionar)
  const guardar = useResultados((s) => s.guardar)
  const recalculados = useResultados((s) => s.recalculados)
  const recalculo = useRecalculo()

  const modoVista: ModoVista | null = info.usa_modo_polvo ? (seleccion?.modo ?? 'lognormal') : null
  const n = seleccion?.realizaciones ?? info.realizaciones_defecto
  const modos: (ModoBarrido | null)[] = modoVista ? modosDe(modoVista) : [null]

  const preLognormal = usePrecalculo(info.clave, info.usa_modo_polvo ? 'lognormal' : null, modos.includes('lognormal') || !info.usa_modo_polvo)
  const preFijo = usePrecalculo(info.clave, 'fijo', modos.includes('fijo'))
  const claveDe = (m: ModoBarrido | null) => claveResultado('experimento', info.clave, m, n, SEMILLA_EXPERIMENTOS)

  const elegidos = modos.map((m) => {
    const pre = m === 'fijo' ? preFijo.data : preLognormal.data
    return { modo: m, elegido: elegirResultado(pre, recalculados[claveDe(m)], pre?.realizaciones === n) }
  })
  const listos = elegidos.flatMap((e) => (e.elegido ? [{ modo: e.modo, ...e.elegido }] : []))
  const completos = listos.length === modos.length
  const error = preLognormal.error ?? preFijo.error
  const faltaRecalcular = listos.some((e) => !e.coincide)

  const estimacionS = modos.reduce((suma, m) => {
    const pre = info.precalculos.find((p) => (p.modo_polvo ?? null) === m)
    return suma + (pre ? estimarSegundos(pre.segundos, pre.realizaciones, n) : 0)
  }, 0)

  const recalcular = () =>
    void recalculo.lanzar(
      modos.map((m) => ({ tipo: 'experimento', clave: info.clave, modo_polvo: m, realizaciones: n, semilla: SEMILLA_EXPERIMENTOS })),
      (resultados) => resultados.forEach((r, i) => guardar(claveDe(modos[i]), r)),
    )

  const descargarCsv = async () => {
    for (const e of listos) {
      if (e.resultado.archivo_csv) await descargarArchivo(e.resultado.archivo_csv, `${info.clave.toLowerCase()}${e.modo ? `_${e.modo}` : ''}_${e.resultado.realizaciones}.csv`)
    }
  }

  const abrirEnExplorar = () =>
    carga.pedir(info.preset, {
      ajuste: modoVista && modoVista !== 'ambos' ? { modelo_polvo: modoVista } : undefined,
      despues: () => void navegar('/explorar'),
    })

  const filasInsignias = listos[0]?.resultado.filas ?? []
  const Vista = VISTAS[info.clave]

  return (
    <section className="mx-auto flex max-w-[1340px] flex-col gap-2.5 px-6 pt-3 pb-6">
      <Cabecera info={info} />
      <AlertaAlcance>
        Este experimento usa su propia configuración ({rotuloClave(info.clave)}). Los ajustes de Explorar no se aplican aquí.
      </AlertaAlcance>

      <div className="flex flex-wrap items-center gap-1.5">
        {insigniasExperimento(info.clave, info.configuracion, filasInsignias, modoVista).map((t) => (
          <Badge key={t} variant="outline" className="cifra border-borde-fuerte font-normal text-muted-foreground">
            {t}
          </Badge>
        ))}
        <Button variant="ghost" size="sm" className="ml-auto h-7" onClick={abrirEnExplorar} disabled={carga.cargando}>
          <SquareArrowOutUpRight aria-hidden />
          Abrir su configuración en Explorar
        </Button>
        <DialogoCargaEscenario {...carga.dialogo} />
      </div>

      {info.clave === 'E5' ? (
        <VistaE5 />
      ) : (
        <>
          <BarraRecalculo
            className="border-y border-border py-1.5"
            controles={
              <div className="flex items-center gap-4">
                {modoVista && (
                  <div className="flex items-center gap-2">
                    <Label className="text-xs text-muted-foreground">Polvo</Label>
                    <ToggleGroup
                      type="single"
                      size="sm"
                      variant="outline"
                      value={modoVista}
                      onValueChange={(v) => v && seleccionar(info.clave, { modo: v as ModoVista })}
                      disabled={recalculo.enCurso}
                      aria-label="Modo de polvo del barrido"
                    >
                      {MODOS_VISTA.map((m) => (
                        <ToggleGroupItem key={m.valor} value={m.valor} className="px-2.5 text-xs">
                          {m.texto}
                        </ToggleGroupItem>
                      ))}
                    </ToggleGroup>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Label htmlFor={`realizaciones-${info.clave}`} className="text-xs text-muted-foreground">
                    Realizaciones
                  </Label>
                  <Select
                    value={String(n)}
                    onValueChange={(v) => seleccionar(info.clave, { realizaciones: Number(v) })}
                    disabled={recalculo.enCurso}
                  >
                    <SelectTrigger id={`realizaciones-${info.clave}`} size="sm" className="cifra w-[88px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {OPCIONES_REALIZACIONES_BARRIDO.map((o) => (
                        <SelectItem key={o} value={String(o)} className="cifra">
                          {o}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            }
            origen={completos ? textoOrigen(listos) : 'cargando el precalculado'}
            aviso={completos && faltaRecalcular ? `Se ve el precalculado: pulsa Recalcular para usar ${n} realizaciones.` : null}
            estado={recalculo.estado}
            enCurso={recalculo.enCurso}
            estimacionS={estimacionS}
            alRecalcular={recalcular}
            alCancelar={recalculo.cancelar}
          />

          {error && !completos ? (
            <p className="text-muted-foreground" role="alert">
              No se pudo cargar el resultado precalculado: {error.message}
            </p>
          ) : !completos || !Vista ? (
            <div className="grid grid-cols-3 gap-4" aria-busy="true" aria-label="Cargando los gráficos">
              {Array.from({ length: 3 }, (_, i) => (
                <Skeleton key={i} className="h-[290px] rounded-lg" />
              ))}
            </div>
          ) : (
            <div className={cn('transition-opacity duration-150', recalculo.enCurso && 'opacity-60')}>
              <Vista
                resultados={listos.map((e) => ({ modo: e.modo, resultado: e.resultado }))}
                umbralSnrDb={info.snr_umbral_db}
                alDescargarCsv={descargarCsv}
              />
            </div>
          )}
        </>
      )}
    </section>
  )
}
