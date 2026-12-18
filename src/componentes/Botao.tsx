import type { ButtonHTMLAttributes } from 'react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: 'principal' | 'secundario'
  carregando?: boolean
}

// Botão com área de toque de 44px, estado de carregando e duas variantes.
export function Botao({ variante = 'principal', carregando = false, disabled, className = '', children, ...resto }: Props) {
  const base = 'inline-flex min-h-11 w-full items-center justify-center rounded-md px-5 text-base font-medium transition-colors duration-150 disabled:opacity-50'
  const cores = variante === 'principal'
    ? 'bg-destaque text-destaque-texto hover:opacity-90'
    : 'border border-borda bg-superficie text-texto hover:bg-fundo'
  return (
    <button className={`${base} ${cores} ${className}`} disabled={disabled || carregando} {...resto}>
      {carregando ? 'Aguarde…' : children}
    </button>
  )
}
