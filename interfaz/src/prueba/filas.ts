/** Filas de resultados para las pruebas: solo los campos que importan, el resto a null. */

import type { Fila } from '@/experimentos/resultados'

export function fila(parcial: Partial<Fila>): Fila {
  return { experimento: 'prueba', caso: null, ...parcial } as Fila
}
