import { Fragment } from 'react'

/**
 * Los mensajes de validación de app/core/params.py usan **negrita** y *cursiva* de Markdown.
 * Se pintan como <strong> y <em> sin interpretar HTML.
 */
export function TextoAviso({ texto }: { texto: string }) {
  const partes = texto.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)
  return (
    <>
      {partes.map((parte, i) => {
        if (parte.startsWith('**') && parte.endsWith('**')) return <strong key={i}>{parte.slice(2, -2)}</strong>
        if (parte.startsWith('*') && parte.endsWith('*') && parte.length > 2) return <em key={i}>{parte.slice(1, -1)}</em>
        return <Fragment key={i}>{parte}</Fragment>
      })}
    </>
  )
}
