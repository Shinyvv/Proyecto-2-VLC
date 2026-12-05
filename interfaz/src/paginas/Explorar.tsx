import { PendienteDeFase } from './PendienteDeFase'

export default function Explorar() {
  return (
    <PendienteDeFase
      etiqueta="Explorar"
      titulo="Explorar el enlace"
      descripcion="Escena 3D de la nave con el LED y el receptor, controles de entorno, posición, hardware y simulación, y los resultados del punto actual con sus curvas frente a la distancia."
      fase={4}
    />
  )
}
