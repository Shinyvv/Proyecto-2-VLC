/** Gráfico de detalle del punto actual: uno a la vez (F3): pérdidas, ruido o distribución de la SNR. */

import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, Tooltip as TooltipGrafico, XAxis, YAxis } from 'recharts'

import { memo } from 'react'

import type { Esquemas } from '@/api/cliente'
import { CajaTooltip, MarcoGrafico } from '@/componentes/graficos/comun'
import { EJE, REJILLA, rotuloReferencia } from '@/componentes/graficos/ejes'
import { ChartContainer } from '@/componentes/ui/chart'
import { descargarDesdeApi } from '@/lib/descargas'
import * as formato from '@/lib/formato'
import { factores, series } from '@/tema/tokens'

import type { Parametros } from '../parametros'

type Punto = Esquemas['RespuestaPunto']

const ALTO = 'h-[188px]'

/** Valores a la derecha de las barras como un segundo eje de categorías: no se solapan con ellas. */
function ejeValores(valores: Record<string, string>, ancho: number) {
  return (
    <YAxis
      yAxisId="valor"
      type="category"
      dataKey="nombre"
      orientation="right"
      {...EJE}
      axisLine={false}
      interval={0}
      width={ancho}
      tickFormatter={(n: string) => valores[n] ?? ''}
    />
  )
}

function csvPunto(p: Parametros) {
  return () => descargarDesdeApi('/api/punto?formato=csv', p, `punto_${p.escenario.toLowerCase()}_d${p.distancia_m}.csv`)
}

// --- Cascada de pérdidas ----------------------------------------------------------------------

export const GraficoPerdidas = memo(function GraficoPerdidas({ punto, parametros }: { punto: Punto; parametros: Parametros }) {
  const p = punto.perdidas
  if (p.fuera_fov || p.p_r_dbm === null || p.geometrico_db === null || p.concentrador_db === null) {
    return (
      <MarcoGrafico titulo="Cascada de pérdidas (dB)" nombrePng="perdidas.png" alDescargarCsv={csvPunto(parametros)}>
        <p className={`${ALTO} flex items-center justify-center px-4 text-center text-xs text-muted-foreground`}>
          El LED está fuera del campo de visión del receptor: no llega potencia y no hay cascada que mostrar.
        </p>
      </MarcoGrafico>
    )
  }
  const pasos: { nombre: string; db: number; color: string }[] = [
    { nombre: 'Térmico', db: p.termico_db ?? 0, color: factores.temperatura },
    { nombre: 'Geométrico', db: p.geometrico_db, color: factores.geometria },
    { nombre: 'Concentrador', db: p.concentrador_db, color: series['chart-3'] },
    { nombre: 'Filtro', db: p.filtro_db, color: series['chart-7'] },
    { nombre: 'Polvo', db: p.polvo_db, color: factores.polvo },
  ]
  let nivel = p.p_t25_dbm
  const datos = [
    { nombre: 'P_t (25 °C)', rango: [0, p.p_t25_dbm], valor: `${formato.numero(p.p_t25_dbm, 1)} dBm`, color: series['chart-4'] },
    ...pasos.map((s) => {
      const inicio = nivel
      nivel += s.db
      return { nombre: s.nombre, rango: [inicio, nivel], valor: `${s.db >= 0 ? '+' : ''}${formato.numero(s.db, 1)} dB`, color: s.color }
    }),
    { nombre: 'P_r', rango: [0, p.p_r_dbm], valor: `${formato.numero(p.p_r_dbm, 1)} dBm`, color: series['chart-1'] },
  ]
  // Dominio en múltiplos de 10 dB que incluye el 0 (referencia de los dBm); marcas cada 20 dB
  const niveles = datos.flatMap((d) => d.rango).concat(0)
  const dominio: [number, number] = [Math.floor(Math.min(...niveles) / 10) * 10, Math.ceil(Math.max(...niveles) / 10) * 10]
  const marcas: number[] = []
  for (let v = Math.ceil(dominio[0] / 20) * 20; v <= dominio[1]; v += 20) marcas.push(v)
  const valores = Object.fromEntries(datos.map((d) => [d.nombre, d.valor]))

  return (
    <MarcoGrafico titulo="Cascada de pérdidas (dB, sin bloqueo)" nombrePng="perdidas.png" alDescargarCsv={csvPunto(parametros)}>
      <ChartContainer config={{}} className={`${ALTO} aspect-auto w-full`}>
        <BarChart data={datos} layout="vertical" margin={{ left: 0, right: 0, top: 4, bottom: 0 }}>
          <CartesianGrid {...REJILLA} horizontal={false} vertical />
          <XAxis type="number" {...EJE} domain={dominio} ticks={marcas} tickFormatter={(v: number) => formato.numero(v, 0)} />
          <YAxis yAxisId="nombre" type="category" dataKey="nombre" {...EJE} interval={0} width={84} />
          {ejeValores(valores, 70)}
          <ReferenceLine yAxisId="nombre" x={0} stroke={EJE.stroke} />
          <TooltipGrafico
            cursor={false}
            content={({ active, payload }) =>
              active && payload?.length ? (
                <CajaTooltip titulo={String(payload[0].payload.nombre)} filas={[{ nombre: 'Valor', valor: String(payload[0].payload.valor) }]} />
              ) : null
            }
          />
          <Bar yAxisId="nombre" dataKey="rango" isAnimationActive={false} radius={2}>
            {datos.map((d) => (
              <Cell key={d.nombre} fill={d.color} />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>
    </MarcoGrafico>
  )
})

// --- Reparto del ruido -------------------------------------------------------------------------

export const GraficoRuido = memo(function GraficoRuido({ punto, parametros }: { punto: Punto; parametros: Parametros }) {
  const r = punto.ruido
  const datos = [
    { nombre: 'Shot de señal', varianza: r.shot_senal, color: series['chart-1'] },
    { nombre: 'Shot de fondo', varianza: r.shot_fondo, color: series['chart-4'] },
    { nombre: 'Térmico', varianza: r.termico, color: factores.temperatura },
  ].map((d) => ({ ...d, porcentaje: r.total > 0 ? (100 * d.varianza) / r.total : 0 }))
  const valores = Object.fromEntries(datos.map((d) => [d.nombre, `${formato.numero(d.porcentaje, 1)} %`]))
  return (
    <MarcoGrafico titulo="Reparto del ruido (% de la varianza total)" nombrePng="ruido.png" alDescargarCsv={csvPunto(parametros)}>
      <ChartContainer config={{}} className={`${ALTO} aspect-auto w-full`}>
        <BarChart data={datos} layout="vertical" margin={{ left: 0, right: 0, top: 4, bottom: 0 }}>
          <CartesianGrid {...REJILLA} horizontal={false} vertical />
          <XAxis type="number" {...EJE} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v: number) => `${v} %`} />
          <YAxis yAxisId="nombre" type="category" dataKey="nombre" {...EJE} interval={0} width={88} />
          {ejeValores(valores, 52)}
          <TooltipGrafico
            cursor={false}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              const d = payload[0].payload as (typeof datos)[number]
              return (
                <CajaTooltip
                  titulo={d.nombre}
                  filas={[
                    { nombre: 'Varianza', valor: `${formato.potenciaDiez(d.varianza, 2)} A²` },
                    { nombre: 'Del total', valor: `${formato.numero(d.porcentaje, 1)} %` },
                  ]}
                />
              )
            }}
          />
          <Bar yAxisId="nombre" dataKey="porcentaje" isAnimationActive={false} radius={2} maxBarSize={26}>
            {datos.map((d) => (
              <Cell key={d.nombre} fill={d.color} />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>
      <p className="cifra text-[11px] text-muted-foreground">Varianza total {formato.potenciaDiez(r.total, 2)} A²</p>
    </MarcoGrafico>
  )
})

// --- Distribución de la SNR ----------------------------------------------------------------------

export const GraficoSnr = memo(function GraficoSnr({ punto, parametros }: { punto: Punto; parametros: Parametros }) {
  const d = punto.distribucion
  const datos = d.conteos.map((n, i) => ({
    centro: (d.bordes_db[i] + d.bordes_db[i + 1]) / 2,
    desde: d.bordes_db[i],
    hasta: d.bordes_db[i + 1],
    n,
  }))
  const minimo = Math.min(d.umbral_db, d.bordes_db[0] ?? d.umbral_db) - 2
  const maximo = Math.max(d.umbral_db, d.bordes_db[d.bordes_db.length - 1] ?? d.umbral_db) + 2
  const paso = maximo - minimo > 30 ? 10 : 5
  const dominio: [number, number] = [Math.floor(minimo / paso) * paso, Math.ceil(maximo / paso) * paso]
  const marcas: number[] = []
  for (let v = dominio[0]; v <= dominio[1]; v += paso) marcas.push(v)
  // Con β fijo todas las realizaciones con señal dan la misma SNR: un único intervalo ocupado
  const ocupados = datos.filter((b) => b.n > 0)
  const unica = ocupados.length === 1 ? ocupados[0] : null

  return (
    <MarcoGrafico titulo="Distribución de la SNR por realización (dB)" nombrePng="snr.png" alDescargarCsv={csvPunto(parametros)}>
      {ocupados.length === 0 ? (
        <p className={`${ALTO} flex items-center justify-center text-xs text-muted-foreground`}>Ninguna realización recibe señal.</p>
      ) : unica ? (
        <div className={`${ALTO} flex flex-col justify-center gap-1 px-2 text-xs leading-4 text-muted-foreground`}>
          <p>
            Las {unica.n} realizaciones con señal dan la misma SNR,{' '}
            <span className="cifra text-foreground">{formato.db(unica.centro)}</span>: β no fluctúa, así que no hay dispersión que dibujar.
          </p>
          <p className="cifra">
            Umbral γth {formato.db(d.umbral_db, 2)} · diferencia {formato.db(unica.centro - d.umbral_db)}
          </p>
        </div>
      ) : (
        <ChartContainer config={{}} className={`${ALTO} aspect-auto w-full`}>
          <BarChart data={datos} margin={{ left: 0, right: 8, top: 14, bottom: 0 }} barCategoryGap={0}>
            <CartesianGrid {...REJILLA} />
            <XAxis type="number" dataKey="centro" {...EJE} domain={dominio} ticks={marcas} tickFormatter={(v: number) => formato.numero(v, 0)} />
            <YAxis {...EJE} width={36} allowDecimals={false} />
            <ReferenceLine x={d.umbral_db} stroke={series['chart-8']} strokeDasharray="4 3" label={rotuloReferencia(`γth ${formato.numero(d.umbral_db, 2)}`, 'top')} />
            <TooltipGrafico
              cursor={false}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const b = payload[0].payload as (typeof datos)[number]
                return (
                  <CajaTooltip
                    titulo={`${formato.numero(b.desde, 1)} a ${formato.numero(b.hasta, 1)} dB`}
                    filas={[{ nombre: 'Realizaciones', valor: String(b.n) }]}
                  />
                )
              }}
            />
            <Bar dataKey="n" fill={series['chart-1']} isAnimationActive={false} />
          </BarChart>
        </ChartContainer>
      )}
      <p className="cifra text-[11px] leading-4 text-muted-foreground">
        {d.n_bajo_umbral} de {d.n_total} bajo el umbral
        {d.n_cero > 0 && ` · ${d.n_cero} con SNR = 0 (bloqueo o fuera del FOV), no dibujadas`}
      </p>
    </MarcoGrafico>
  )
})
