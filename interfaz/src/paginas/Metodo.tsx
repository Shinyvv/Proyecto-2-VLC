/**
 * Método (fase 1, 4.5): validación Monte Carlo del detector OOK, supuestos del modelo con sus
 * limitaciones y referencias, en pestañas. La pestaña elegida se conserva al cambiar de sección.
 */

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/componentes/ui/tabs'
import { useMetodo, type Pestana } from '@/metodo/estado'
import { PestanaValidacion } from '@/metodo/PestanaValidacion'
import { PestanaReferencias, PestanaSupuestos } from '@/metodo/PestanasTexto'

const PESTANAS: { valor: Pestana; texto: string }[] = [
  { valor: 'validacion', texto: 'Validación Monte Carlo' },
  { valor: 'supuestos', texto: 'Supuestos' },
  { valor: 'referencias', texto: 'Referencias' },
]

export default function Metodo() {
  const pestana = useMetodo((s) => s.pestana)
  const poner = useMetodo((s) => s.poner)

  return (
    <section className="mx-auto flex max-w-[1340px] flex-col gap-2 px-6 pt-3 pb-6">
      <Tabs value={pestana} onValueChange={(v) => poner({ pestana: v as Pestana })} className="gap-2">
        <header className="flex items-center gap-4">
          <p className="etiqueta-bloque">Método</p>
          <h1 className="sr-only">Método: validación, supuestos y referencias</h1>
          <TabsList>
            {PESTANAS.map((p) => (
              <TabsTrigger key={p.valor} value={p.valor} className="px-3 text-xs">
                {p.texto}
              </TabsTrigger>
            ))}
          </TabsList>
        </header>
        <TabsContent value="validacion">
          <PestanaValidacion />
        </TabsContent>
        <TabsContent value="supuestos">
          <PestanaSupuestos />
        </TabsContent>
        <TabsContent value="referencias">
          <PestanaReferencias />
        </TabsContent>
      </Tabs>
    </section>
  )
}
