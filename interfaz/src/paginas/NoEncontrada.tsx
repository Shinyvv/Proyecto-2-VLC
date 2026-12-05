import { Link } from 'react-router'

import { Button } from '@/componentes/ui/button'

export default function NoEncontrada() {
  return (
    <section className="mx-auto flex max-w-5xl flex-col gap-3 px-6 py-8">
      <p className="etiqueta-bloque">Página no encontrada</p>
      <h1 className="text-xl leading-7 font-semibold">Esta dirección no corresponde a ninguna sección</h1>
      <Button asChild variant="secondary" className="self-start">
        <Link to="/">Ir a Inicio</Link>
      </Button>
    </section>
  )
}
