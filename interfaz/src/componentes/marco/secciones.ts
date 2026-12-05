/** Secciones de la navegación principal, en el orden de la barra. */
export interface Seccion {
  ruta: string
  texto: string
  /** Activa solo con la ruta exacta (Inicio); el resto también con sus subrutas. */
  exacta?: boolean
}

export const SECCIONES: Seccion[] = [
  { ruta: '/', texto: 'Inicio', exacta: true },
  { ruta: '/explorar', texto: 'Explorar' },
  { ruta: '/region', texto: 'Región operativa' },
  { ruta: '/experimentos', texto: 'Experimentos' },
  { ruta: '/metodo', texto: 'Método' },
  { ruta: '/conclusiones', texto: 'Conclusiones' },
]

export const NOMBRE_APLICACION = 'Simulador de Enlace VLC Industrial'
