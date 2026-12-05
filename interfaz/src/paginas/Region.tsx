import { PendienteDeFase } from './PendienteDeFase'

export default function Region() {
  return (
    <PendienteDeFase
      etiqueta="Región operativa"
      titulo="Dónde funciona el enlace"
      descripcion="Mapas de BER y de probabilidad de interrupción según el polvo y la distancia, con la frontera BER = 10⁻³, para la región E5 del informe o para tu escenario."
      fase={5}
    />
  )
}
