import type { Aviso } from '@/api/cliente'

/** Resumen de una línea: "Sin avisos" o "1 error · 1 aviso · 2 notas". */
export function resumenAvisos(avisos: Aviso[]): string {
  const n = (nivel: Aviso['nivel']) => avisos.filter((a) => a.nivel === nivel).length
  const partes = [
    [n('error'), 'error', 'errores'],
    [n('warning'), 'aviso', 'avisos'],
    [n('info'), 'nota', 'notas'],
  ]
    .filter(([c]) => (c as number) > 0)
    .map(([c, uno, varios]) => `${c} ${c === 1 ? uno : varios}`)
  return partes.length ? partes.join(' · ') : 'Sin avisos'
}
