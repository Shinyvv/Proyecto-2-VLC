/**
 * Guion del recorrido guiado (fase 1, sección 6): siete pasos, tres de ellos con dos estados (A y B)
 * que avanzan con la misma flecha. Cada estado dice qué sección abre, con qué parámetros de Explorar
 * (cambios sobre E0), cámara y capas, qué elementos resalta y la frase, que se rellena con las cifras
 * del motor ya precargadas (decisión de la fase 7): así nunca discrepa de lo que se ve en pantalla.
 */

import type { Camara, Capa } from '@/explorar/almacen'
import type { Parametros } from '@/explorar/parametros'
import type { ModoVista } from '@/experimentos/resultados'
import * as formato from '@/lib/formato'

/** Cifras que piden las frases. Las rellena `useCifrasPaso` con las consultas ya en caché. */
export interface CifrasPaso {
  snrDb?: number | null
  umbralDb?: number
  margenDb?: number
  outage?: number
  ber?: number | null
  pB?: number
  /** Distancia y β a los que la BER del barrido E1 cruza 10⁻³. */
  cruceE1?: { distancia_m: number; beta_por_m: number } | null
  distanciaSegura?: { distancia_m: number | null; estado: 'cruce' | 'corte_fov' | 'todo_seguro' | 'nada_seguro' }
  betaPunto?: number
  validacion?: { dentro: number; total: number; correcto: boolean }
}

/** Qué datos necesita la frase de un paso. */
export type DatoFrase = 'punto' | 'curva' | 'e1' | 'validacion'

export interface PasoExplorar {
  cambios: Partial<Parametros>
  camara: Camara
  capas: Capa[]
}

export interface Paso {
  /** Número del paso (1 a 7) y, si tiene dos estados, cuál es ([1, 2] o [2, 2]). */
  numero: number
  sub: [number, number] | null
  titulo: string
  ruta: string
  /** Estado de Explorar en este paso (también marca el punto en Región operativa). */
  explorar?: PasoExplorar
  /** Experimento abierto y su modo de polvo. */
  experimento?: { clave: string; modo: ModoVista | null }
  /** Valores de `data-presentacion` que se resaltan; el resto se atenúa. */
  resaltado: string[]
  datos: DatoFrase[]
  frase: (c: CifrasPaso) => string | null
}

export const TOTAL_PASOS = 7
export const ESCENARIO_RECORRIDO = 'E0'

const CAPAS_BASE: Capa[] = ['cono', 'fov', 'rayo', 'etiquetas', 'rejilla']

const POLVO_LOGNORMAL: Partial<Parametros> = { beta_por_m: 0.2, modelo_polvo: 'lognormal', sigma_ln: 0.35, distancia_m: 7 }

/** "0" si es exactamente cero; si no, con tres decimales como en los KPI. */
function outageCorto(v: number): string {
  return v === 0 ? '0' : formato.outage(v)
}

export const PASOS: Paso[] = [
  {
    numero: 1,
    sub: null,
    titulo: 'Referencia E0',
    ruta: '/explorar',
    explorar: { cambios: {}, camara: 'perspectiva', capas: CAPAS_BASE },
    resaltado: ['escena'],
    datos: [],
    frase: () => 'Un LED a 5 m del suelo y un receptor a 1 m, justo debajo: 4 m de enlace en aire limpio.',
  },
  {
    numero: 2,
    sub: null,
    titulo: 'Enlace limpio',
    ruta: '/explorar',
    explorar: { cambios: {}, camara: 'lateral', capas: CAPAS_BASE },
    resaltado: ['kpis'],
    datos: ['punto'],
    frase: ({ snrDb, margenDb, umbralDb }) =>
      snrDb == null || margenDb === undefined || umbralDb === undefined
        ? null
        : `Todo cumple: SNR de ${formato.db(snrDb)}, ${formato.db(margenDb)} por encima del umbral de ${formato.db(umbralDb)}.`,
  },
  {
    numero: 3,
    sub: [1, 2],
    titulo: 'Polvo lognormal',
    ruta: '/explorar',
    explorar: { cambios: POLVO_LOGNORMAL, camara: 'lateral', capas: [...CAPAS_BASE, 'polvo'] },
    resaltado: ['kpi-outage', 'kpi-ber'],
    datos: ['punto'],
    frase: ({ outage, ber }) =>
      outage === undefined || ber == null
        ? null
        : `Con polvo que fluctúa, el enlace se cae el ${formato.numero(100 * outage, 0)}${formato.ESPACIO}% del tiempo (BER ${formato.ber(ber)}).`,
  },
  {
    numero: 3,
    sub: [2, 2],
    titulo: 'Polvo fijo',
    ruta: '/explorar',
    explorar: { cambios: { ...POLVO_LOGNORMAL, modelo_polvo: 'fijo' }, camara: 'lateral', capas: [...CAPAS_BASE, 'polvo'] },
    resaltado: ['kpi-outage', 'comportamiento-polvo_fijo'],
    datos: ['punto'],
    frase: ({ outage, ber }) =>
      outage === undefined || ber == null
        ? null
        : `Con el mismo polvo medio pero fijo: outage ${outageCorto(outage)} y BER ${formato.ber(ber)}. Son las fluctuaciones las que cortan el enlace.`,
  },
  {
    numero: 4,
    sub: null,
    titulo: 'Bloqueo',
    ruta: '/explorar',
    explorar: { cambios: { p_b: 0.2 }, camara: 'perspectiva', capas: [...CAPAS_BASE, 'obstaculo'] },
    resaltado: ['kpi-ber', 'comportamiento-bloqueo'],
    datos: ['punto'],
    frase: ({ outage, ber }) =>
      outage === undefined || ber == null
        ? null
        : `Outage ${formato.numero(outage, 2)}, cercano a p_b. La BER (${formato.numero(ber, 2)}) es la mitad de p_b por construcción: para el bloqueo, mira el outage.`,
  },
  {
    numero: 5,
    sub: [1, 2],
    titulo: 'Barrido E1',
    ruta: '/experimentos/E1',
    experimento: { clave: 'E1', modo: 'lognormal' },
    resaltado: ['grafico-outage'],
    datos: ['e1'],
    frase: ({ cruceE1 }) =>
      cruceE1 === undefined
        ? null
        : cruceE1 === null
          ? 'El barrido E1 muestra cómo sube la BER con el polvo a distancia fija.'
          : `A ${formato.distancia(cruceE1.distancia_m, 0)}, la BER cruza 10⁻³ con muy poco polvo (β ≈ ${formato.beta(cruceE1.beta_por_m, 3)}).`,
  },
  {
    numero: 5,
    sub: [2, 2],
    titulo: 'Región operativa',
    ruta: '/region',
    explorar: {
      cambios: { ...POLVO_LOGNORMAL, fov_grados: 90 },
      camara: 'perspectiva',
      capas: [...CAPAS_BASE, 'polvo'],
    },
    resaltado: ['mapa', 'tu-punto'],
    datos: ['curva'],
    frase: ({ distanciaSegura, betaPunto }) => {
      if (!distanciaSegura || betaPunto === undefined) return null
      const inicio = 'La frontera blanca separa dónde funciona el enlace.'
      const beta = formato.beta(betaPunto, 1)
      return distanciaSegura.estado === 'cruce' || distanciaSegura.estado === 'corte_fov'
        ? `${inicio} Con β = ${beta}, la distancia máxima segura es ${formato.distancia(distanciaSegura.distancia_m, 1)}.`
        : inicio
    },
  },
  {
    numero: 6,
    sub: [1, 2],
    titulo: 'Wi-Fi 5 GHz',
    ruta: '/experimentos/wifi',
    experimento: { clave: 'WIFI', modo: null },
    resaltado: ['aviso-limitaciones', 'graficos-wifi'],
    datos: [],
    frase: () => 'Wi-Fi alcanza más en este modelo, que no incluye la interferencia industrial: la ventaja principal de VLC.',
  },
  {
    numero: 6,
    sub: [2, 2],
    titulo: 'Validación',
    ruta: '/metodo',
    resaltado: ['veredicto'],
    datos: ['validacion'],
    frase: ({ validacion: v }) =>
      !v
        ? null
        : v.correcto
          ? `${v.dentro} de ${v.total} puntos Monte Carlo caen dentro del intervalo: el detector está bien implementado.`
          : `${v.dentro} de ${v.total} puntos Monte Carlo caen dentro del intervalo.`,
  },
  {
    numero: 7,
    sub: null,
    titulo: 'Cierre',
    ruta: '/conclusiones',
    resaltado: ['conclusion-1', 'conclusion-2'],
    datos: [],
    frase: () => 'Densificar luminarias donde hay polvo y desplegar varias para cubrir bloqueos.',
  },
]

/** Parámetros de Explorar de un paso a partir de E0. */
export function parametrosPaso(paso: Paso, base: Parametros): Parametros | null {
  return paso.explorar ? { ...base, ...paso.explorar.cambios } : null
}

/**
 * Cambios de vista que habría que hacer a mano sin el recorrido (cámara de Explorar al pasar de un
 * paso de Explorar a otro). El prompt pide como mucho cuatro.
 */
export function cambiosDeVista(pasos: Paso[]): number {
  let n = 0
  let anterior: Camara | null = null
  for (const p of pasos) {
    if (p.ruta !== '/explorar' || !p.explorar) continue
    if (anterior !== null && p.explorar.camara !== anterior) n++
    anterior = p.explorar.camara
  }
  return n
}

/**
 * β al que la BER cruza 10⁻³ en el barrido E1 (interpolando en log₁₀ BER), a su distancia fija.
 * Null si no cruza dentro del barrido.
 */
export function cruceBer(
  filas: { distancia_m?: number | null; beta_por_m?: number | null; ber_media?: number | null }[],
  objetivo = 1e-3,
) {
  const puntos = filas
    .filter((f) => f.distancia_m != null && f.beta_por_m != null && f.ber_media != null && f.ber_media > 0)
    .map((f) => ({ d: f.distancia_m!, beta: f.beta_por_m!, ber: f.ber_media! }))
    .sort((a, b) => a.beta - b.beta)
  for (let i = 1; i < puntos.length; i++) {
    const a = puntos[i - 1]
    const b = puntos[i]
    if (a.ber <= objetivo && b.ber > objetivo) {
      const t = (Math.log10(objetivo) - Math.log10(a.ber)) / (Math.log10(b.ber) - Math.log10(a.ber))
      return { distancia_m: a.d, beta_por_m: a.beta + t * (b.beta - a.beta) }
    }
  }
  return null
}
