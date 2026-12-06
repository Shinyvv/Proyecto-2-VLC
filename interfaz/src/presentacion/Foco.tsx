/**
 * Foco del recorrido: atenúa toda la pantalla salvo los elementos marcados con
 * `data-presentacion="clave"` del paso, con un contorno alrededor de cada uno.
 * Propio: shadcn no tiene un foco de este tipo. Es una capa SVG fija que no captura el puntero (se
 * puede seguir girando la escena o pasando por los gráficos). Mide en cada fotograma porque los
 * elementos aparecen tras la carga diferida y se mueven con el scroll y las transiciones; solo
 * vuelve a pintar si algo cambia.
 */

import { useEffect, useState } from 'react'

const HOLGURA = 6
/** Fotogramas con las medidas quietas antes de desplazar la página para que se vea lo resaltado. */
const FOTOGRAMAS_QUIETOS = 10

interface Caja {
  x: number
  y: number
  ancho: number
  alto: number
}

function medir(claves: string[]): { cajas: Caja[]; completas: boolean } {
  const cajas: Caja[] = []
  let completas = true
  for (const clave of claves) {
    const encontradas = Array.from(document.querySelectorAll<HTMLElement>(`[data-presentacion="${clave}"]`))
      .map((e) => e.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0)
    if (encontradas.length === 0) completas = false
    cajas.push(...encontradas.map((r) => ({ x: r.x, y: r.y, ancho: r.width, alto: r.height })))
  }
  return { cajas, completas }
}

/** Desplaza el área principal lo justo para que se vea el conjunto resaltado. */
function mostrar(cajas: Caja[]) {
  const principal = document.querySelector('main')
  if (!principal || cajas.length === 0) return
  const marco = principal.getBoundingClientRect()
  const arriba = Math.min(...cajas.map((c) => c.y)) - HOLGURA - 8
  const abajo = Math.max(...cajas.map((c) => c.y + c.alto)) + HOLGURA + 8
  let delta = 0
  if (abajo > marco.bottom) delta = Math.min(abajo - marco.bottom, arriba - marco.top)
  else if (arriba < marco.top) delta = arriba - marco.top
  if (Math.abs(delta) > 1) principal.scrollBy({ top: delta, behavior: 'smooth' })
}

export function Foco({ claves }: { claves: string[] }) {
  const [cajas, setCajas] = useState<Caja[]>([])
  const clave = claves.join('|')

  useEffect(() => {
    let id = 0
    let firma = ''
    let quietos = 0
    let mostrado = false
    const lista = clave.split('|')
    const ciclo = () => {
      const { cajas: nuevas, completas } = medir(lista)
      const nueva = nuevas.map((c) => [c.x, c.y, c.ancho, c.alto].map(Math.round).join(',')).join(';')
      if (nueva !== firma) {
        firma = nueva
        quietos = 0
        setCajas(nuevas)
      } else if (completas && !mostrado && ++quietos >= FOTOGRAMAS_QUIETOS) {
        mostrado = true
        mostrar(nuevas)
      }
      id = requestAnimationFrame(ciclo)
    }
    id = requestAnimationFrame(ciclo)
    return () => cancelAnimationFrame(id)
  }, [clave])

  if (cajas.length === 0) return null

  return (
    <svg className="pointer-events-none fixed inset-0 z-40 size-full" aria-hidden data-foco>
      <defs>
        <mask id="mascara-foco">
          <rect width="100%" height="100%" fill="white" />
          {cajas.map((c, i) => (
            <rect key={i} x={c.x - HOLGURA} y={c.y - HOLGURA} width={c.ancho + 2 * HOLGURA} height={c.alto + 2 * HOLGURA} rx={10} fill="black" />
          ))}
        </mask>
      </defs>
      <rect width="100%" height="100%" fill="rgb(0 0 0 / 0.6)" mask="url(#mascara-foco)" />
      {cajas.map((c, i) => (
        <rect
          key={i}
          x={c.x - HOLGURA}
          y={c.y - HOLGURA}
          width={c.ancho + 2 * HOLGURA}
          height={c.alto + 2 * HOLGURA}
          rx={10}
          fill="none"
          stroke="var(--ring)"
          strokeWidth={2}
        />
      ))}
    </svg>
  )
}
