import type { ButtonHTMLAttributes } from 'react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: 'principal' | 'secundario' | 'texto'
  carregando?: boolean
}

// Botão com área de toque de 52px (principal/secundário) e variante de texto para ações leves.
export function Botao({ variante = 'principal', carregando = false, disabled, className = '', children, type = 'button', ...resto }: Props) {
  const base = 'inline-flex items-center justify-center gap-2 font-medium transition-[background-color,opacity,transform] duration-150 active:scale-[0.99] disabled:pointer-events-none'
  const estilos = {
    principal: 'min-h-[52px] w-full rounded-md bg-destaque px-5 text-base text-destaque-texto disabled:opacity-30',
    secundario: 'min-h-[52px] w-full rounded-md border border-borda-forte bg-transparent px-5 text-base text-texto active:bg-destaque-suave disabled:opacity-40',
    texto: 'min-h-11 px-0 text-[15px] font-semibold text-texto disabled:opacity-40',
  }[variante]
  return (
    <button type={type} className={`${base} ${estilos} ${className}`} disabled={disabled || carregando} {...resto}>
      {carregando ? 'Aguarde…' : children}
    </button>
  )
}
