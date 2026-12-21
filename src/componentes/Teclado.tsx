import { useRef } from 'react'
import { Delete } from 'lucide-react'
import type { Tecla } from '../dados/teclado'

type Props = { aoTeclar: (t: Tecla) => void }

// Três colunas largas de números (vírgula, 0 e 000 embaixo) e o apagar à direita, na altura toda.
const NUMEROS: Tecla[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '000']

// Teclado de valor. Segurar "apagar" limpa tudo.
// As teclas ocupam a altura que sobrar na tela (quem chama define a altura do teclado).
export function Teclado({ aoTeclar }: Props) {
  const segurar = useRef<number | undefined>(undefined)
  const limpou = useRef(false)

  const vibrar = () => { if ('vibrate' in navigator) navigator.vibrate?.(6) }
  const tecla = 'flex min-h-11 items-center justify-center rounded-md bg-destaque-suave text-texto transition-colors duration-100 select-none active:bg-bege'

  return (
    <div className="grid h-full grid-cols-[1fr_1fr_1fr_0.82fr] grid-rows-4 gap-2 baixa:gap-y-1" role="group" aria-label="Teclado">
      {NUMEROS.map((t) => (
        <button
          key={t}
          type="button"
          aria-label={t === ',' ? 'Vírgula' : t}
          onClick={() => { vibrar(); aoTeclar(t) }}
          className={`${tecla} ${t === ',' ? 'text-[34px] leading-none' : t === '000' ? 'text-[26px]' : 'text-[30px]'} font-[450]`}
        >
          <span className={`numeros ${t === ',' ? '-mt-3' : ''}`}>{t}</span>
        </button>
      ))}
      <button
        type="button"
        aria-label="Apagar (segure para limpar)"
        onPointerDown={() => {
          limpou.current = false
          segurar.current = window.setTimeout(() => { limpou.current = true; vibrar(); aoTeclar('limpar') }, 550)
        }}
        onPointerUp={() => window.clearTimeout(segurar.current)}
        onPointerLeave={() => window.clearTimeout(segurar.current)}
        onClick={() => {
          if (limpou.current) return
          vibrar()
          aoTeclar('apagar')
        }}
        className={`${tecla} col-start-4 row-span-4 row-start-1 text-texto-suave`}
      >
        <Delete size={28} strokeWidth={1.6} />
      </button>
    </div>
  )
}
