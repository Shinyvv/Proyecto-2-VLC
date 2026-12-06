/**
 * Región operativa (fase 1, 4.3; P8 C): mapas β × d de la BER y del outage con la frontera
 * BER = 10⁻³, para E5 del informe (precalculado, lognormal o fijo) o para el escenario de Explorar
 * (calculado a demanda con progreso). El punto de Explorar se marca solo si el mapa es de su
 * escenario; la distancia máxima segura sale siempre de su curva. "Llevar a Explorar" cambia β y d.
 */

import { ArrowRight, Calculator, Map as IconoMapa } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { useNavigate } from 'react-router'

import { useExperimentos } from '@/api/consultas'
import { BarraRecalculo } from '@/componentes/trabajos/BarraRecalculo'
import { Button } from '@/componentes/ui/button'
import { Card, CardContent } from '@/componentes/ui/card'
import { Label } from '@/componentes/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/componentes/ui/select'
import { Skeleton } from '@/componentes/ui/skeleton'
import { ToggleGroup, ToggleGroupItem } from '@/componentes/ui/toggle-group'
import { TEXTO_MODO } from '@/experimentos/catalogo'
import {
  claveResultado, elegirResultado, OPCIONES_REALIZACIONES_BARRIDO, SEMILLA_EXPERIMENTOS, usePrecalculo, useResultados,
  type ModoBarrido, type ResultadoElegido,
} from '@/experimentos/resultados'
import { useExplorar } from '@/explorar/almacen'
import { useParametrosExplorar } from '@/explorar/cargaEscenario'
import { alPaso, RANGOS, type Parametros } from '@/explorar/parametros'
import { descargarArchivo } from '@/lib/descargas'
import * as formato from '@/lib/formato'
import { cn } from '@/lib/utils'
import { AvisoRegion, TEXTO_BETA } from '@/region/AvisoRegion'
import { BarraPunto } from '@/region/BarraPunto'
import { useDiferencias } from '@/region/consultas'
import { CurvasE2 } from '@/region/CurvasE2'
import {
  claveRegion, dentroDeMalla, elegirMiEscenario, hayMiEscenario, mallaDe, textoExtension, type Malla,
} from '@/region/datos'
import { useRegion, type Fuente, type Vista } from '@/region/estado'
import type { Celda } from '@/region/MapaRegion'
import { estimarSegundos, textoSegundos } from '@/trabajos/progreso'
import { useRecalculo } from '@/trabajos/useRecalculo'

const MapaRegion = lazy(() => import('@/region/MapaRegion'))

/** Alto de cada mapa: con él, la barra "Tu punto" queda visible sin scroll a 1366 × 768. */
const ALTO_MAPA = 340
const ALTO_MARCO = ALTO_MAPA + 28

const FUENTES: { valor: Fuente; texto: string }[] = [
  { valor: 'e5', texto: 'E5 del informe' },
  { valor: 'mi', texto: 'Mi escenario' },
]
const VISTAS: { valor: Vista; texto: string }[] = [
  { valor: '2d', texto: '2D' },
  { valor: '3d', texto: '3D' },
]
const MODOS: ModoBarrido[] = ['lognormal', 'fijo']

function textoOrigen(fuente: Fuente, elegido: ResultadoElegido | null): string {
  if (!elegido) return fuente === 'mi' ? 'sin calcular para tu escenario' : 'cargando el precalculado'
  const r = elegido.resultado
  const origen = fuente === 'mi' ? 'tu escenario' : elegido.origen
  const base = `${origen} · ${r.realizaciones ?? '?'} realizaciones · semilla ${r.semilla}`
  return elegido.origen === 'recalculado' && r.segundos !== null && r.segundos !== undefined ? `${base} · ${formato.numero(r.segundos, 1)} s` : base
}

function EsqueletoMapa({ vista }: { vista: Vista }) {
  return (
    <div className={cn('grid gap-4', vista === '2d' ? 'grid-cols-2' : 'grid-cols-1')} aria-busy="true" aria-label="Cargando el mapa">
      {Array.from({ length: vista === '2d' ? 2 : 1 }, (_, i) => (
        <Skeleton key={i} className="rounded-lg" style={{ height: ALTO_MARCO }} />
      ))}
    </div>
  )
}

/** "Mi escenario" sin calcular: qué se calculará, cuánto tarda y el botón. */
function VacioMiEscenario({
  esBeta, extension, n, estimacionS, cambiado, enCurso, alCalcular,
}: { esBeta: boolean; extension: string | null; n: number; estimacionS: number | null; cambiado: boolean; enCurso: boolean; alCalcular: () => void }) {
  return (
    <Card className="justify-center py-6" style={{ height: ALTO_MARCO }}>
      <CardContent className="mx-auto flex max-w-xl flex-col items-start gap-3 px-6">
        <p className="flex items-center gap-2 font-semibold">
          <IconoMapa className="size-4" aria-hidden />
          {esBeta ? 'Este mapa no se puede calcular con polvo Beta' : 'Calcula el mapa de tu escenario'}
        </p>
        {esBeta ? (
          <p className="text-muted-foreground">{TEXTO_BETA} Cambia el modelo de polvo a lognormal o fijo en Explorar.</p>
        ) : (
          <>
            <p className="text-muted-foreground">
              Mismos parámetros que en Explorar, con {extension ?? 'la malla de E5'} como ejes: {n} realizaciones por punto
              {estimacionS !== null && `, ${textoSegundos(estimacionS)} en total`}. Se guarda mientras dure la sesión.
            </p>
            {cambiado && !enCurso && <p className="text-xs text-muted-foreground">Tu escenario ha cambiado desde el último cálculo.</p>}
            {enCurso ? (
              <p className="text-xs text-muted-foreground" role="status">
                Calculando: el progreso y Cancelar están en la barra de arriba.
              </p>
            ) : (
              <Button size="sm" onClick={alCalcular}>
                <Calculator aria-hidden />
                Calcular para mi escenario
              </Button>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}

/** Valores de la celda pulsada y "Llevar a Explorar" (solo cambia β y d, P8 C). */
function ContenidoCelda({
  m, celda, corresponde, esBeta, alLlevar,
}: { m: Malla; celda: Celda; corresponde: boolean; esBeta: boolean; alLlevar: (beta: number, d: number) => void }) {
  const f = m.celdas[celda.i]?.[celda.j]
  const beta = m.betas[celda.i]
  const d = m.ds[celda.j]
  return (
    <div className="flex flex-col gap-2 text-xs">
      <p className="cifra font-medium">
        β = {formato.beta(beta, 2)} · d = {formato.distancia(d)}
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
        <dt className="text-muted-foreground">BER</dt>
        <dd className="cifra text-right">{formato.ber(f?.ber_media)}</dd>
        <dt className="text-muted-foreground">Outage</dt>
        <dd className="cifra text-right">
          {formato.outage(f?.outage)} {formato.intervalo(f?.outage_ic_inf, f?.outage_ic_sup)}
        </dd>
      </dl>
      {!corresponde && (
        <p className="leading-4 text-atencion">
          {esBeta
            ? 'Tu escenario usa polvo Beta: en Explorar cambiará d, pero β no mueve su β medio.'
            : 'Tu escenario difiere de este mapa: en Explorar solo cambiarán β y d.'}
        </p>
      )}
      <Button size="sm" onClick={() => alLlevar(beta, d)}>
        Llevar a Explorar
        <ArrowRight aria-hidden />
      </Button>
    </div>
  )
}

function ContenidoRegion({ parametros }: { parametros: Parametros }) {
  const navegar = useNavigate()
  const cambiar = useExplorar((s) => s.cambiar)
  const experimentos = useExperimentos()
  const infoE5 = experimentos.data?.find((e) => e.clave === 'E5')
  const infoE2 = experimentos.data?.find((e) => e.clave === 'E2')
  const { fuente, vista, modo: modoElegido, realizaciones, poner } = useRegion()
  const recalculados = useResultados((s) => s.recalculados)
  const guardar = useResultados((s) => s.guardar)
  const recalculo = useRecalculo()

  const esBeta = parametros.modelo_polvo === 'beta'
  const modoEscenario: ModoBarrido = parametros.modelo_polvo === 'fijo' ? 'fijo' : 'lognormal'
  const modo = modoElegido ?? 'lognormal' // el del informe; el aviso ofrece cambiarlo si es lo único distinto
  const n = realizaciones ?? infoE5?.realizaciones_defecto ?? 200

  // E5 del informe: precalculado o recalculado (compartido con Experimentos)
  const pre = usePrecalculo('E5', fuente === 'e5' ? modo : modoEscenario)
  const claveE5 = claveResultado('experimento', 'E5', modo, n, SEMILLA_EXPERIMENTOS)
  const elegidoE5 = elegirResultado(pre.data, recalculados[claveE5], pre.data?.realizaciones === n)
  const diferencias = useDiferencias(parametros, modo, fuente === 'e5')

  // Mi escenario: calculado a demanda y guardado durante la sesión
  const elegidoMi = elegirMiEscenario(recalculados, parametros, n)

  const elegido = fuente === 'e5' ? elegidoE5 : elegidoMi
  const resultado = elegido?.resultado
  const m = resultado ? mallaDe(resultado) : null
  const mallaE5 = pre.data ? mallaDe(pre.data) : null

  const corresponde = fuente === 'e5' ? diferencias.data?.coincide === true : elegidoMi !== null
  const { beta_por_m: beta, distancia_m: d } = parametros
  const dentro = m !== null && dentroDeMalla(m, beta, d)
  const punto = corresponde && dentro ? { beta, d } : null
  const fuera = m && !dentro ? `tu punto (β = ${formato.beta(beta, 2)}, d = ${formato.distancia(d)}) queda fuera del mapa (${textoExtension(m)})` : null

  const precalculo = infoE5?.precalculos.find((p) => p.modo_polvo === (fuente === 'e5' ? modo : modoEscenario))
  const estimacionS = precalculo ? estimarSegundos(precalculo.segundos, precalculo.realizaciones, n) : null

  const calcularE5 = () =>
    void recalculo.lanzar(
      [{ tipo: 'experimento', clave: 'E5', modo_polvo: modo, realizaciones: n, semilla: SEMILLA_EXPERIMENTOS }],
      ([r]) => guardar(claveE5, r),
    )
  const calcularMiEscenario = () => {
    poner({ fuente: 'mi' })
    if (esBeta || recalculo.enCurso) return
    const p = parametros // el cálculo es del escenario de este momento
    const clave = claveRegion(p, n)
    // La semilla del cálculo es la del escenario; se manda también para que el resultado la indique
    void recalculo.lanzar([{ tipo: 'region', parametros: p, realizaciones: n, semilla: p.semilla }], ([r]) => guardar(clave, r))
  }

  const llevarAExplorar = (b: number, dd: number) => {
    cambiar({ beta_por_m: alPaso(b, RANGOS.beta_por_m.paso), distancia_m: alPaso(dd, RANGOS.distancia_m.paso) })
    void navegar('/explorar')
  }

  const nombreBase = fuente === 'e5' ? `e5_${modo}_${resultado?.realizaciones ?? n}` : `region_mi_escenario_${resultado?.realizaciones ?? n}`
  const descargarCsv = async () => {
    if (resultado?.archivo_csv) await descargarArchivo(resultado.archivo_csv, `${nombreBase}.csv`)
  }

  const aviso =
    elegido && !elegido.coincide
      ? fuente === 'e5'
        ? `Se ve el precalculado: pulsa Recalcular para usar ${n} realizaciones.`
        : `Calculado con ${elegido.resultado.realizaciones} realizaciones: pulsa Recalcular para usar ${n}.`
      : null

  const ocupado = recalculo.enCurso

  return (
    <section className="mx-auto flex max-w-[1340px] flex-col gap-2 px-6 pt-3 pb-6">
      <header className="flex items-baseline gap-3">
        <p className="etiqueta-bloque">Región operativa</p>
        <h1 className="text-base leading-6 font-semibold">Dónde funciona el enlace</h1>
        <p className="truncate text-xs text-muted-foreground">BER y probabilidad de interrupción según el polvo (β) y la distancia (d)</p>
      </header>

      <BarraRecalculo
        className="border-y border-border py-1.5"
        controles={
          <div className="flex items-center gap-4">
            <ToggleGroup
              type="single"
              size="sm"
              variant="outline"
              value={fuente}
              onValueChange={(v) => v && poner({ fuente: v as Fuente })}
              disabled={ocupado}
              aria-label="Mapa"
            >
              {FUENTES.map((f) => (
                <ToggleGroupItem key={f.valor} value={f.valor} className="px-2.5 text-xs">
                  {f.texto}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <ToggleGroup type="single" size="sm" variant="outline" value={vista} onValueChange={(v) => v && poner({ vista: v as Vista })} aria-label="Vista">
              {VISTAS.map((v) => (
                <ToggleGroupItem key={v.valor} value={v.valor} className="px-2.5 text-xs">
                  {v.texto}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            {fuente === 'e5' && (
              <div className="flex items-center gap-2">
                <Label className="text-xs text-muted-foreground">Polvo</Label>
                <ToggleGroup
                  type="single"
                  size="sm"
                  variant="outline"
                  value={modo}
                  onValueChange={(v) => v && poner({ modo: v as ModoBarrido })}
                  disabled={ocupado}
                  aria-label="Modo de polvo del mapa E5"
                >
                  {MODOS.map((mo) => (
                    <ToggleGroupItem key={mo} value={mo} className="px-2.5 text-xs">
                      {TEXTO_MODO[mo]}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Label htmlFor="realizaciones-region" className="text-xs text-muted-foreground">
                Realizaciones
              </Label>
              <Select value={String(n)} onValueChange={(v) => poner({ realizaciones: Number(v) })} disabled={ocupado}>
                <SelectTrigger id="realizaciones-region" size="sm" className="cifra w-[88px]">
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
        origen={textoOrigen(fuente, elegido)}
        aviso={aviso}
        estado={recalculo.estado}
        enCurso={ocupado}
        estimacionS={estimacionS}
        alRecalcular={fuente === 'e5' ? calcularE5 : calcularMiEscenario}
        alCancelar={recalculo.cancelar}
        deshabilitado={fuente === 'mi' && esBeta}
        textoBoton={fuente === 'mi' && !elegidoMi ? 'Calcular' : 'Recalcular'}
      />

      <AvisoRegion
        fuente={fuente}
        modo={modo}
        parametros={parametros}
        diferencias={diferencias}
        fuera={fuera}
        alCalcularMiEscenario={calcularMiEscenario}
        alCambiarModo={(mo) => poner({ modo: mo })}
        ocupado={ocupado}
      />

      <div data-presentacion="mapa">
        {m ? (
          <Suspense fallback={<EsqueletoMapa vista={vista} />}>
            <div className={cn('transition-opacity duration-150', ocupado && 'opacity-60')}>
              <MapaRegion
                malla={m}
                vista={vista}
                punto={punto}
                alto={ALTO_MAPA}
                nombreBase={nombreBase}
                alDescargarCsv={resultado?.archivo_csv ? descargarCsv : undefined}
                contenidoCelda={(celda) => (
                  <ContenidoCelda m={m} celda={celda} corresponde={corresponde} esBeta={esBeta} alLlevar={llevarAExplorar} />
                )}
              />
            </div>
          </Suspense>
        ) : fuente === 'mi' ? (
          <VacioMiEscenario
            esBeta={esBeta}
            extension={mallaE5 ? textoExtension(mallaE5) : null}
            n={n}
            estimacionS={estimacionS}
            cambiado={hayMiEscenario(recalculados)}
            enCurso={ocupado}
            alCalcular={calcularMiEscenario}
          />
        ) : pre.error ? (
          <p className="text-muted-foreground" role="alert" style={{ minHeight: ALTO_MARCO }}>
            No se pudo cargar el mapa precalculado de E5: {pre.error.message}
          </p>
        ) : (
          <EsqueletoMapa vista={vista} />
        )}
      </div>

      <BarraPunto parametros={parametros} />

      {infoE2 && <CurvasE2 modo={fuente === 'e5' ? modo : modoEscenario} info={infoE2} />}
    </section>
  )
}

function SinParametros({ error, reintentar }: { error: Error | null; reintentar: () => void }) {
  return (
    <section className="mx-auto flex max-w-[1340px] flex-col gap-3 px-6 py-5">
      <p className="etiqueta-bloque">Región operativa</p>
      {error ? (
        <div className="flex items-center gap-3" role="alert">
          <p className="text-muted-foreground">No se pudo cargar el escenario de partida: {error.message}</p>
          <Button variant="outline" size="sm" onClick={reintentar}>
            Reintentar
          </Button>
        </div>
      ) : (
        <EsqueletoMapa vista="2d" />
      )}
    </section>
  )
}

export default function Region() {
  const { parametros, error, reintentar } = useParametrosExplorar()
  if (!parametros) return <SinParametros error={error} reintentar={reintentar} />
  return <ContenidoRegion parametros={parametros} />
}

