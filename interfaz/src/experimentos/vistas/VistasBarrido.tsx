/**
 * Vistas de los experimentos con curvas: E1 (polvo), E2 (distancia), E3 (bloqueo), E4 (temperatura)
 * y la comparación con Wi-Fi. Mismas reglas que la app Streamlit anterior (app/components/sweeps.py y
 * comparison.py): BER en log, outage con IC, SNR oculta donde la BER satura, referencias rotuladas.
 */

import { Info } from 'lucide-react'

import { Alert, AlertDescription, AlertTitle } from '@/componentes/ui/alert'
import { TarjetaComportamiento } from '@/explorar/TarjetaComportamiento'
import * as formato from '@/lib/formato'
import { factores, neutrosGrafico, series } from '@/tema/tokens'

import { CASOS_E4, CASOS_WIFI, TEXTO_MODO } from '../catalogo'
import { PanelesMetricas } from '../graficos/PanelesMetricas'
import { LECTOR_WIFI, type EjeX, type Serie } from '../graficos/series'
import type { ModoBarrido, ResultadoTabla } from '../resultados'

export interface PropsVista {
  resultados: { modo: ModoBarrido | null; resultado: ResultadoTabla }[]
  umbralSnrDb: number
  alDescargarCsv: () => Promise<void>
}

const TRAZO_MODO = { lognormal: 'continuo', fijo: 'discontinuo' } as const

const EJE_BETA: EjeX = {
  valor: (f) => f.beta_por_m,
  titulo: 'β medio (m⁻¹)',
  marca: (v) => formato.numero(v, 2),
  tooltip: (v) => `β = ${formato.beta(v, 3)}`,
  marcas: [0, 0.05, 0.1, 0.15, 0.2],
}

const EJE_DISTANCIA: EjeX = {
  valor: (f) => f.distancia_m,
  titulo: 'Distancia d (m)',
  marca: (v) => formato.numero(v, 0),
  tooltip: (v) => `d = ${formato.distancia(v)}`,
  marcas: [4, 5, 6, 7, 8, 9],
}

const EJE_BLOQUEO: EjeX = {
  valor: (f) => f.p_b,
  titulo: 'Probabilidad de bloqueo p_b',
  marca: (v) => formato.numero(v, 2),
  tooltip: (v) => `p_b = ${formato.numero(v, 3)}`,
  marcas: [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3],
}

const EJE_TEMPERATURA: EjeX = {
  valor: (f) => f.t_a_c,
  titulo: 'Temperatura ambiente T_a (°C)',
  marca: (v) => formato.numero(v, 0),
  tooltip: (v) => `T_a = ${formato.temperatura(v)}`,
  marcas: [25, 35, 45, 55, 65, 70],
}

const ALTO = 'h-[262px]'
const ALTO_CON_TARJETA = 'h-[200px]'

const conFijo = (p: PropsVista) => p.resultados.some((r) => r.modo === 'fijo')

// --- E1: polvo -------------------------------------------------------------------------------

export function VistaE1(p: PropsVista) {
  const lista: Serie[] = p.resultados.map(({ modo, resultado }) => ({
    id: modo ?? 'serie',
    nombre: `Polvo ${modo === 'fijo' ? 'fijo' : 'lognormal'}`,
    color: modo === 'fijo' ? series['chart-2'] : series['chart-1'],
    trazo: TRAZO_MODO[modo ?? 'lognormal'],
    filas: resultado.filas,
  }))
  const tarjeta = conFijo(p)
  return (
    <PanelesMetricas
      series={lista}
      eje={EJE_BETA}
      metricas={['ber', 'outage', 'snr']}
      umbralSnrDb={p.umbralSnrDb}
      alDescargarCsv={p.alDescargarCsv}
      nombreBase="e1"
      alto={tarjeta ? ALTO_CON_TARJETA : ALTO}
      debajo={tarjeta ? { outage: <TarjetaComportamiento tipo="polvo_fijo" /> } : undefined}
    />
  )
}

// --- E2: distancia ------------------------------------------------------------------------------

const COLOR_BETA = [series['chart-1'], series['chart-2'], series['chart-3']]

export function VistaE2(p: PropsVista) {
  const ambos = p.resultados.length > 1
  const lista: Serie[] = p.resultados.flatMap(({ modo, resultado }) => {
    const betas = [...new Set(resultado.filas.map((f) => f.beta_por_m ?? 0))].sort((a, b) => a - b)
    return betas.map((beta, i) => ({
      id: `${modo}_${i}`,
      nombre: `β = ${formato.beta(beta, 1)}${ambos && modo ? ` (${TEXTO_MODO[modo].toLowerCase()})` : ''}`,
      color: COLOR_BETA[i % COLOR_BETA.length],
      trazo: ambos ? TRAZO_MODO[modo ?? 'lognormal'] : 'continuo',
      filas: resultado.filas.filter((f) => f.beta_por_m === beta),
    }))
  })
  const tarjeta = conFijo(p)
  return (
    <PanelesMetricas
      series={lista}
      eje={EJE_DISTANCIA}
      metricas={['ber', 'outage', 'snr']}
      umbralSnrDb={p.umbralSnrDb}
      alDescargarCsv={p.alDescargarCsv}
      nombreBase="e2"
      alto={tarjeta ? ALTO_CON_TARJETA : ALTO}
      debajo={tarjeta ? { outage: <TarjetaComportamiento tipo="polvo_fijo" /> } : undefined}
    />
  )
}

// --- E3: bloqueo --------------------------------------------------------------------------------

export function VistaE3(p: PropsVista) {
  const filas = p.resultados[0]?.resultado.filas ?? []
  const lista: Serie[] = [
    { id: 'simulado', nombre: 'Simulado (outage con IC 95 %)', color: series['chart-1'], filas },
    {
      id: 'ref_outage', nombre: 'Referencia P_out = p_b', color: neutrosGrafico.umbrales, filas, referencia: true,
      metricas: ['outage'], valor: { outage: (f) => f.p_b ?? null },
    },
    {
      id: 'ref_ber', nombre: 'Referencia BER = 0.5 · p_b', color: neutrosGrafico.umbrales, filas, referencia: true, trazo: 'punteado',
      metricas: ['ber'], valor: { ber: (f) => (f.p_b === null || f.p_b === undefined ? null : 0.5 * f.p_b) },
    },
  ]
  return (
    <PanelesMetricas
      series={lista}
      eje={EJE_BLOQUEO}
      metricas={['outage', 'ber']}
      titulos={{ outage: 'Probabilidad de interrupción (métrica informativa, IC 95 %)', ber: 'BER media (vale 0.5 · p_b por construcción)' }}
      umbralSnrDb={p.umbralSnrDb}
      alDescargarCsv={p.alDescargarCsv}
      nombreBase="e3"
      alto={ALTO_CON_TARJETA}
      debajo={{ ber: <TarjetaComportamiento tipo="bloqueo" /> }}
    />
  )
}

// --- E4: temperatura ----------------------------------------------------------------------------

/** Caída de la SNR media entre la temperatura más baja y la más alta del barrido. */
function caidaSnr(filas: ResultadoTabla['filas']): { desde: number; hasta: number; db: number } | null {
  const ordenadas = filas.filter((f) => f.t_a_c !== null && f.t_a_c !== undefined && f.snr_db_media !== null && f.snr_db_media !== undefined)
    .sort((a, b) => (a.t_a_c ?? 0) - (b.t_a_c ?? 0))
  const primera = ordenadas[0]
  const ultima = ordenadas[ordenadas.length - 1]
  if (!primera || !ultima || primera === ultima) return null
  return { desde: primera.t_a_c ?? 0, hasta: ultima.t_a_c ?? 0, db: (primera.snr_db_media ?? 0) - (ultima.snr_db_media ?? 0) }
}

export function VistaE4(p: PropsVista) {
  const filas = p.resultados[0]?.resultado.filas ?? []
  const casos = Object.entries(CASOS_E4)
  const lista: Serie[] = casos.map(([clave, c]) => ({ id: clave, nombre: c.nombre, color: c.color, filas: filas.filter((f) => f.caso === clave) }))
  const caidas = lista.map((s) => ({ nombre: CASOS_E4[s.id]?.nombre ?? s.id, caida: caidaSnr(s.filas) }))
  const rango = caidas[0]?.caida
  return (
    <div className="flex flex-col gap-2">
      <PanelesMetricas
        series={lista}
        eje={EJE_TEMPERATURA}
        metricas={['snr', 'ber', 'outage']}
        umbralSnrDb={p.umbralSnrDb}
        alDescargarCsv={p.alDescargarCsv}
        nombreBase="e4"
        alto={ALTO}
      />
      {rango && (
        <p className="cifra text-center text-[11px] leading-4 text-muted-foreground">
          Entre {formato.temperatura(rango.desde)} y {formato.temperatura(rango.hasta)}, la SNR media baja{' '}
          {caidas.map((c, i) => `${i > 0 ? ' y ' : ''}${formato.db(c.caida?.db)} (${i === 0 ? 'referencia' : 'cerca de la transición'})`).join('')}
          : solo cerca de la transición se nota en la BER y el outage.
        </p>
      )}
    </div>
  )
}

// --- Wi-Fi 5 GHz --------------------------------------------------------------------------------

export function VistaWifi(p: PropsVista) {
  const filas = p.resultados[0]?.resultado.filas ?? []
  const limpio = filas.filter((f) => f.caso === 'limpio')
  const polvo = filas.filter((f) => f.caso === 'polvo')
  const lista: Serie[] = [
    { id: 'vlc_limpio', nombre: CASOS_WIFI.limpio, color: series['chart-1'], filas: limpio },
    { id: 'vlc_polvo', nombre: CASOS_WIFI.polvo, color: factores.polvo, filas: polvo },
    // El polvo no afecta a 5 GHz: las columnas Wi-Fi son idénticas en los dos casos
    { id: 'wifi', nombre: 'Wi-Fi 5 GHz (sin EMI ni multitrayecto)', color: series['chart-2'], trazo: 'discontinuo', filas: limpio, lector: LECTOR_WIFI },
  ]
  return (
    <div className="flex flex-col gap-3">
      <Alert className="border-borde-fuerte py-2" data-presentacion="aviso-limitaciones">
        <Info aria-hidden />
        <AlertTitle className="text-xs">Comparación parcial: favorece a Wi-Fi</AlertTitle>
        <AlertDescription className="text-xs leading-4">
          El modelo Wi-Fi (pérdida en dos pendientes con quiebre a 5 m, sombra lognormal de 4 dB, BPSK a 1 Mb/s y 15 dB
          más de pérdida al bloquear) no incluye la interferencia electromagnética industrial ni el multitrayecto, y el
          polvo no afecta a 5 GHz. La ventaja principal de VLC en planta, su inmunidad a la interferencia, no aparece aquí.
        </AlertDescription>
      </Alert>
      <div data-presentacion="graficos-wifi">
        <PanelesMetricas
          series={lista}
          eje={EJE_DISTANCIA}
          metricas={['ber', 'outage', 'snr']}
          umbralSnrDb={p.umbralSnrDb}
          alDescargarCsv={p.alDescargarCsv}
          nombreBase="wifi"
          alto="h-[214px]"
          rotuloUmbralSnr={`γth de VLC ${formato.numero(p.umbralSnrDb, 2)} dB`}
        />
      </div>
    </div>
  )
}
