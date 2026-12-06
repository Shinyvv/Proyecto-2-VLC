/**
 * Textos de Inicio (fase 1, 4.1): las cuatro tarjetas de entrada y la banda de los cuatro factores.
 * Las ecuaciones van con la notación tipográfica de la interfaz (superíndices, β, ·, −).
 */

import type { Factor } from '@/tema/tokens'

export type Miniatura = 'escena' | 'mapa' | 'experimentos' | 'validacion'

export interface Entrada {
  ruta: string
  etiqueta: string
  titulo: string
  descripcion: string
  miniatura: Miniatura
}

export const ENTRADAS: Entrada[] = [
  {
    ruta: '/explorar',
    etiqueta: 'Explorar',
    titulo: 'El enlace en directo',
    descripcion: 'Mueve el receptor, añade polvo, bloqueo o calor y mira la SNR, la BER y el outage al momento.',
    miniatura: 'escena',
  },
  {
    ruta: '/region',
    etiqueta: 'Región operativa',
    titulo: 'Dónde funciona el enlace',
    descripcion: 'La BER según el polvo y la distancia, con la frontera BER = 10⁻³ y tu punto marcado.',
    miniatura: 'mapa',
  },
  {
    ruta: '/experimentos',
    etiqueta: 'Experimentos',
    titulo: 'Seis experimentos y Wi-Fi',
    descripcion: 'Barridos de polvo, distancia, bloqueo y temperatura, el desglose por factor y la comparación con Wi-Fi.',
    miniatura: 'experimentos',
  },
  {
    ruta: '/metodo',
    etiqueta: 'Método',
    titulo: 'Por qué fiarse del modelo',
    descripcion: 'Validación Monte Carlo del detector, supuestos con sus limitaciones y referencias.',
    miniatura: 'validacion',
  },
]

export interface BloqueFactor {
  factor: Exclude<Factor, 'combinado'>
  etiqueta: string
  ecuacion: string
  frase: string
  experimento: 'E1' | 'E2' | 'E3' | 'E4'
}

export const FACTORES: BloqueFactor[] = [
  {
    factor: 'geometria',
    etiqueta: 'Geometría',
    ecuacion: 'cosᵐφ / d²',
    frase: 'La ganancia cae con la distancia y el ángulo. Si ψ supera el FOV, el enlace se corta.',
    experimento: 'E2',
  },
  {
    factor: 'polvo',
    etiqueta: 'Polvo',
    ecuacion: 'exp(−β·d)',
    frase: 'Atenúa con la distancia recorrida. Con el modelo lognormal, la atenuación fluctúa.',
    experimento: 'E1',
  },
  {
    factor: 'bloqueo',
    etiqueta: 'Bloqueo',
    ecuacion: 'Bernoulli(p_b)',
    frase: 'Un obstáculo corta la línea de visión, sea cual sea el margen de SNR.',
    experimento: 'E3',
  },
  {
    factor: 'temperatura',
    etiqueta: 'Temperatura',
    ecuacion: 'T_j = T_a + 60 °C',
    frase: 'Menos potencia del LED y más ruido térmico al calentarse: un efecto pequeño.',
    experimento: 'E4',
  },
]
