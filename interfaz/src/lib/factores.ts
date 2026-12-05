import { factores, series, type Factor } from '@/tema/tokens'

/** Texto de la etiqueta mono de cada factor (el campo `factor` de /api/experimentos). */
export const ETIQUETA_FACTOR: Record<string, string> = {
  geometria: 'Geometría',
  polvo: 'Polvo',
  bloqueo: 'Bloqueo',
  temperatura: 'Temperatura',
  combinado: 'Combinado',
  comparacion: 'Comparación',
}

/** Color del factor; la comparación con Wi-Fi usa el naranja de la serie Wi-Fi. */
export function colorFactor(factor: string): string {
  return factor in factores ? factores[factor as Factor] : series['chart-2']
}
