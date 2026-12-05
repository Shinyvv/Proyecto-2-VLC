/**
 * Supuestos (con filtro por etiqueta B, S, D y las seis limitaciones aparte) y Referencias (R1 a
 * R16) de Método. El texto sale de contenido.ts, transcrito de docs/ y comprobado contra ellos.
 */

import { ExternalLink } from 'lucide-react'
import { useState } from 'react'

import { Card, CardContent } from '@/componentes/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/componentes/ui/table'
import { ToggleGroup, ToggleGroupItem } from '@/componentes/ui/toggle-group'

import { LIMITACIONES, REFERENCIAS, SUPUESTOS, TEXTO_ETIQUETA, type Supuesto, type TipoEtiqueta } from './contenido'
import { InsigniaEtiqueta, TextoMarcado } from './TextoMarcado'

const TIPOS: TipoEtiqueta[] = ['B', 'S', 'D']

/** Etiquetas del supuesto, las del título y las del texto (como "Se omite la componente dispersada [D]"). */
function tiposDe(s: Supuesto): Set<TipoEtiqueta> {
  const enTexto = [...s.texto.matchAll(/\[([BSD])\]/g)].map((m) => m[1] as TipoEtiqueta)
  return new Set([...s.etiquetas.map((e) => e.tipo), ...enTexto])
}

export function PestanaSupuestos() {
  const [filtro, setFiltro] = useState<TipoEtiqueta[]>([])
  const visibles = filtro.length === 0 ? SUPUESTOS : SUPUESTOS.filter((s) => filtro.some((t) => tiposDe(s).has(t)))

  return (
    <div className="grid grid-cols-[1fr_400px] items-start gap-6">
      <section className="flex flex-col gap-2" aria-labelledby="titulo-supuestos">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 id="titulo-supuestos" className="font-semibold">
            Supuestos del escenario y canal
          </h2>
          <ToggleGroup
            type="multiple"
            size="sm"
            variant="outline"
            value={filtro}
            onValueChange={(v) => setFiltro(v as TipoEtiqueta[])}
            aria-label="Filtrar por etiqueta"
          >
            {TIPOS.map((t) => (
              <ToggleGroupItem key={t} value={t} className="cifra px-2.5 text-xs" aria-label={`${t}: ${TEXTO_ETIQUETA[t]}`}>
                {t}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <p className="text-xs text-muted-foreground">
            {TIPOS.map((t) => `${t}: ${TEXTO_ETIQUETA[t]}`).join(' · ')}
            {filtro.length > 0 && ` · se ven ${visibles.length} de ${SUPUESTOS.length}`}
          </p>
        </div>
        <ul className="flex flex-col gap-2">
          {visibles.map((s) => (
            <li key={s.titulo} className="rounded-lg border border-border bg-card px-3 py-2">
              <p className="text-sm leading-5 text-muted-foreground">
                <span className="mr-1.5 font-semibold text-foreground">{s.titulo}</span>
                {s.etiquetas.map((e) => (
                  <InsigniaEtiqueta key={e.tipo} etiqueta={e} className="mr-1 align-[1px]" />
                ))}
                <span className="ml-0.5">
                  <TextoMarcado texto={s.texto} />
                </span>
              </p>
            </li>
          ))}
        </ul>
      </section>

      <Card className="gap-2 py-3">
        <CardContent className="flex flex-col gap-2 px-4">
          <h2 className="font-semibold">Limitaciones declaradas</h2>
          <ol className="flex list-decimal flex-col gap-1.5 pl-4 text-sm leading-5 text-muted-foreground marker:text-texto-tenue">
            {LIMITACIONES.map((l) => (
              <li key={l.titulo}>
                <span className="font-semibold text-foreground">{l.titulo}:</span> <TextoMarcado texto={l.texto} />
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </div>
  )
}

/** "doi.org/10.1109/TCE.2004.1277847": el enlace sin protocolo, para leerlo en la tabla. */
const textoEnlace = (url: string) => url.replace(/^https?:\/\//, '').replace(/\/$/, '')

export function PestanaReferencias() {
  return (
    <Table className="text-xs">
      <TableHeader>
        <TableRow>
          <TableHead className="w-12">Ref.</TableHead>
          <TableHead>Obra</TableHead>
          <TableHead className="w-[260px]">Enlace</TableHead>
          <TableHead className="w-[340px]">Uso en el modelo</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {REFERENCIAS.map((r) => (
          <TableRow key={r.id} className="align-top">
            <TableCell className="cifra font-medium">{r.id}</TableCell>
            <TableCell className="whitespace-normal text-muted-foreground">
              {r.autores && <span className="text-foreground">{r.autores}, </span>}
              {r.titulo && <em className="text-foreground">{r.titulo}</em>}
              {r.titulo && ', '}
              {r.fuente}
            </TableCell>
            <TableCell className="whitespace-normal">
              {r.enlace ? (
                <a href={r.enlace} target="_blank" rel="noreferrer" className="inline-flex items-start gap-1 break-all text-muted-foreground underline-offset-3 hover:text-foreground hover:underline">
                  {textoEnlace(r.enlace)}
                  <ExternalLink className="mt-0.5 size-3 shrink-0" aria-hidden />
                </a>
              ) : (
                <span className="text-texto-tenue">sin enlace</span>
              )}
            </TableCell>
            <TableCell className="whitespace-normal text-muted-foreground">
              <TextoMarcado texto={r.uso} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
