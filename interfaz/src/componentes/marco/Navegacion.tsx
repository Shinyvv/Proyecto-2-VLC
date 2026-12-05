import { Lightbulb, Presentation } from 'lucide-react'
import { Link, useMatch } from 'react-router'

import { Button } from '@/componentes/ui/button'
import {
  NavigationMenu, NavigationMenuItem, NavigationMenuLink, NavigationMenuList,
} from '@/componentes/ui/navigation-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/componentes/ui/tooltip'

import { NOMBRE_APLICACION, SECCIONES, type Seccion } from './secciones'

function EnlaceSeccion({ seccion }: { seccion: Seccion }) {
  const activa = useMatch({ path: seccion.ruta, end: seccion.exacta ?? false }) !== null
  return (
    <NavigationMenuItem>
      <NavigationMenuLink
        asChild
        active={activa}
        className="h-8 px-2.5 py-1.5 text-muted-foreground hover:bg-accent hover:text-foreground focus:bg-accent data-active:bg-accent data-active:text-foreground data-active:hover:bg-accent data-active:focus:bg-accent"
      >
        <Link to={seccion.ruta} aria-current={activa ? 'page' : undefined}>
          {seccion.texto}
        </Link>
      </NavigationMenuLink>
    </NavigationMenuItem>
  )
}

/** Barra superior común (alto 44 px): nombre, secciones y "Presentar". */
export function Navegacion() {
  return (
    <header className="flex h-11 shrink-0 items-center gap-6 border-b px-4">
      <Link to="/" className="flex items-center gap-2 text-sm font-semibold whitespace-nowrap">
        <Lightbulb className="size-4" aria-hidden />
        {NOMBRE_APLICACION}
      </Link>

      <NavigationMenu viewport={false} aria-label="Secciones">
        <NavigationMenuList className="gap-0.5">
          {SECCIONES.map((s) => (
            <EnlaceSeccion key={s.ruta} seccion={s} />
          ))}
        </NavigationMenuList>
      </NavigationMenu>

      <Tooltip>
        <TooltipTrigger asChild>
          {/* El span recibe el foco y el puntero: un botón deshabilitado no muestra tooltip */}
          <span tabIndex={0} className="ml-auto rounded-lg">
            <Button size="sm" disabled>
              <Presentation aria-hidden />
              Presentar
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent>El recorrido guiado se activa en la fase 7.</TooltipContent>
      </Tooltip>
    </header>
  )
}
