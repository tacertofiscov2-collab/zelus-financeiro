import { useId, type InputHTMLAttributes } from 'react'

type Props = InputHTMLAttributes<HTMLInputElement> & {
  rotulo: string
  erro?: string
  ajuda?: string
}

// Campo com rótulo visível, ajuda e mensagem de erro ligada ao input (acessível).
export function Campo({ rotulo, erro, ajuda, className = '', ...resto }: Props) {
  const id = useId()
  const descricao = erro ? `${id}-erro` : ajuda ? `${id}-ajuda` : undefined
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-texto">{rotulo}</label>
      <input
        id={id}
        aria-invalid={Boolean(erro)}
        aria-describedby={descricao}
        className={`min-h-11 rounded-md border bg-superficie px-3 text-texto placeholder:text-texto-fraco ${erro ? 'border-erro' : 'border-borda'} ${className}`}
        {...resto}
      />
      {erro ? <p id={`${id}-erro`} className="text-sm text-erro">{erro}</p>
        : ajuda ? <p id={`${id}-ajuda`} className="text-sm text-texto-suave">{ajuda}</p> : null}
    </div>
  )
}
