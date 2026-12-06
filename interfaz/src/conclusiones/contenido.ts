/**
 * Las cinco recomendaciones de docs/assumptions.md, transcritas con la notación de la interfaz
 * (β, ≤, 10⁻³) y comprobadas contra el documento en contenido.test.ts. Cada una lleva los estados
 * A y B de la fase 1 (sección 7), como cambios sobre E0: con ellos se calculan las cifras en vivo
 * y "Ver en Explorar" abre la comparación A/B.
 */

import type { Parametros } from '@/explorar/parametros'
import type { Factor } from '@/tema/tokens'

export type Metrica = 'ber' | 'outage' | 'snr' | 'margen'

export interface Recomendacion {
  numero: number
  factor: Exclude<Factor, 'combinado'>
  titulo: string
  /** Experimentos de los que se deriva, tal como los cita el documento ("E1, E2, E5"). */
  experimentos: string | null
  /** Texto del documento con la primera letra en mayúscula; `código` se pinta en mono. */
  texto: string
  a: Partial<Parametros>
  b: Partial<Parametros>
  /** Las dos métricas de la comparación A/B, además del estado del enlace. */
  metricas: [Metrica, Metrica]
  /** Cálculos adicionales para el dato: la curva de B (distancia máxima segura) o más puntos. */
  extra?: { curvaDeB?: true; puntos?: Partial<Parametros>[] }
  nota?: string
}

const POLVO_MODERADO: Partial<Parametros> = { beta_por_m: 0.2, modelo_polvo: 'lognormal', fov_grados: 90 }

export const RECOMENDACIONES: Recomendacion[] = [
  {
    numero: 1,
    factor: 'polvo',
    titulo: 'Limitar el alcance por luminaria en zonas polvorientas',
    experimentos: 'E1, E2, E5',
    texto:
      'Con polvo moderado (`β = 0.2 m⁻¹`), el alcance efectivo bajo `BER ≤ 10⁻³` se reduce drásticamente frente al aire limpio; se recomienda densificar luminarias (espaciamiento ≤ 5–6 m horizontales).',
    a: { ...POLVO_MODERADO, distancia_m: 5.5 },
    b: { ...POLVO_MODERADO, distancia_m: 6.5 },
    metricas: ['ber', 'outage'],
    extra: { curvaDeB: true },
  },
  {
    numero: 2,
    factor: 'bloqueo',
    titulo: 'Diversidad espacial contra bloqueo',
    experimentos: 'E3',
    texto:
      'El bloqueo genera interrupción proporcional a `p_b` independientemente del margen de SNR. En pasillos con AGVs o maquinaria móvil, desplegar múltiples luminarias con cobertura solapada es más efectivo que subir `P_t`.',
    a: { p_b: 0.2 },
    b: { p_b: 0.2, p_t_w: 5 },
    metricas: ['margen', 'outage'],
  },
  {
    numero: 3,
    factor: 'geometria',
    titulo: 'Compromiso FOV vs. luz ambiental',
    experimentos: 'E0–E2',
    texto:
      'Ampliar el FOV de `60°` a `90°` evita el corte geométrico lateral pero incrementa `I_bg` y el ruido shot; usar filtros ópticos pasa-banda y concentradores adecuados al radio de celda.',
    a: { fov_grados: 60, distancia_m: 8.5 },
    b: { fov_grados: 90, distancia_m: 8.5 },
    metricas: ['snr', 'outage'],
    // El coste del FOV amplio, en el centro (d = 4 m): E0 con FOV 60° y con 90°
    extra: { puntos: [{ fov_grados: 60, distancia_m: 4 }, { fov_grados: 90, distancia_m: 4 }] },
  },
  {
    numero: 4,
    factor: 'temperatura',
    titulo: 'Gestión térmica como factor secundario',
    experimentos: 'E4',
    texto:
      'La temperatura ambiente (25–70 °C) degrada la SNR en ≈1.7 dB; en enlaces con margen holgado no compromete la BER, pero en zonas límite con polvo puede empujar al enlace sobre el umbral `10⁻³`, por lo que conviene disipación térmica adecuada en el LED.',
    a: { ...POLVO_MODERADO, distancia_m: 6, t_a_c: 25 },
    b: { ...POLVO_MODERADO, distancia_m: 6, t_a_c: 70 },
    metricas: ['snr', 'outage'],
  },
  {
    numero: 5,
    factor: 'polvo',
    titulo: 'Mantenimiento preventivo de ópticas',
    experimentos: null,
    texto:
      'Aunque no se modela explícitamente la deposición de polvo sobre lentes, los resultados de `β` muestran que pérdidas ópticas adicionales reducen rápidamente el margen de enlace.',
    // Con β = 0, el modelo lognormal da lo mismo que el fijo: así A y B solo difieren en β
    a: { distancia_m: 9, fov_grados: 90, beta_por_m: 0, modelo_polvo: 'lognormal' },
    b: { distancia_m: 9, fov_grados: 90, beta_por_m: 0.02, modelo_polvo: 'lognormal' },
    metricas: ['margen', 'outage'],
    nota: 'El polvo hace de sustituto de la suciedad en la lente, que el modelo no simula.',
  },
]

/** Escenario sobre el que se aplican los estados A y B. */
export const ESCENARIO_BASE = 'E0'
