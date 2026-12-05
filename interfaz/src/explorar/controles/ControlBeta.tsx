import { useId, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'

import type { Aviso } from '@/api/cliente'
import { Input } from '@/componentes/ui/input'
import { Label } from '@/componentes/ui/label'
import { Slider } from '@/componentes/ui/slider'
import { Switch } from '@/componentes/ui/switch'
import * as formato from '@/lib/formato'
import { cn } from '@/lib/utils'

import { useExplorar } from '../almacen'
import { betaDePosicion, MARCAS_BETA, posicionBeta, RANGOS } from '../parametros'
import { AvisosCampo } from './AvisosCampo'
import { EtiquetaControl } from './ControlDeslizante'

const AYUDA =
  'Coeficiente de extinción por polvo β (m⁻¹). Atenuación de Beer-Lambert: exp(−β·d). β = 0 es aire limpio; 0.2 m⁻¹ es polvo moderado. El deslizador es de raíz cuadrada: la mitad del recorrido cubre de 0 a 0.125 m⁻¹. Para un valor exacto, escríbelo en la casilla.'

const MARCAS_EXTENDIDAS = [0.1, 0.5, 1, 1.5]

/**
 * β con escala de raíz cuadrada más casilla numérica y rango ampliado (P24).
 * Propio: el Slider de shadcn es lineal.
 */
export function ControlBeta({ beta, avisos }: { beta: number; avisos: Aviso[] }) {
  const id = useId()
  const { cambiar, iniciarArrastre, terminarArrastre, betaExtendido, ponerBetaExtendido } = useExplorar(
    useShallow((s) => ({
      cambiar: s.cambiar,
      iniciarArrastre: s.iniciarArrastre,
      terminarArrastre: s.terminarArrastre,
      betaExtendido: s.betaExtendido,
      ponerBetaExtendido: s.ponerBetaExtendido,
    })),
  )
  const max = betaExtendido ? RANGOS.beta_por_m_extendido.max : RANGOS.beta_por_m.max
  const [texto, setTexto] = useState(formato.numero(beta, 3))
  // Si β cambia desde fuera (deslizador, deshacer, escenario), la casilla lo refleja
  const [betaMostrada, setBetaMostrada] = useState(beta)
  if (beta !== betaMostrada) {
    setBetaMostrada(beta)
    setTexto(formato.numero(beta, 3))
  }

  const confirmarTexto = () => {
    const valor = Number(texto.replace(',', '.').replace('−', '-'))
    if (texto.trim() === '' || Number.isNaN(valor)) {
      setTexto(formato.numero(beta, 3))
      return
    }
    if (valor > RANGOS.beta_por_m.max && valor <= RANGOS.beta_por_m_extendido.max) ponerBetaExtendido(true)
    cambiar({ beta_por_m: valor }) // fuera de rango llega a la validación y se avisa junto al control
  }

  const marcas = betaExtendido ? MARCAS_EXTENDIDAS : MARCAS_BETA

  return (
    <div className="flex flex-col gap-1.5">
      <EtiquetaControl
        id={id}
        etiqueta="β medio (m⁻¹)"
        ayuda={AYUDA}
        lectura={
          <Input
            id={id}
            inputMode="decimal"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onBlur={confirmarTexto}
            onKeyDown={(e) => e.key === 'Enter' && confirmarTexto()}
            className="cifra h-6 w-16 px-1.5 text-right text-xs"
            aria-label="β medio exacto (m⁻¹)"
          />
        }
      />
      <div>
        <Slider
          min={0}
          max={1}
          step={0.001}
          value={[posicionBeta(beta, max)]}
          onValueChange={([pos]) => cambiar({ beta_por_m: betaDePosicion(pos, max) })}
          onPointerDown={iniciarArrastre}
          onValueCommit={terminarArrastre}
          onLostPointerCapture={terminarArrastre}
          aria-label="β medio"
          aria-valuetext={formato.beta(beta, 3)}
          className="py-1"
        />
        <div className="relative mt-1 h-3" aria-hidden>
          {marcas.map((m, i) => (
            <span
              key={m}
              className={cn(
                'cifra absolute text-[10px] leading-3 text-texto-tenue',
                i === marcas.length - 1 ? '-translate-x-full' : '-translate-x-1/2',
              )}
              style={{ left: `${posicionBeta(m, max) * 100}%` }}
            >
              {m}
            </span>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Switch id={`${id}-ext`} checked={betaExtendido} onCheckedChange={ponerBetaExtendido} className="scale-90" />
        <Label htmlFor={`${id}-ext`} className="text-xs font-normal text-muted-foreground">
          Rango ampliado (hasta 1.5 m⁻¹)
        </Label>
      </div>
      <AvisosCampo avisos={avisos} campos={['beta_por_m']} />
    </div>
  )
}
