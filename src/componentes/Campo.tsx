import { useId, useState, type InputHTMLAttributes } from 'react'
import { Eye, EyeOff } from 'lucide-react'

type Props = InputHTMLAttributes<HTMLInputElement> & {
  rotulo: string
  erro?: string
  ajuda?: string
}

// Campo com rótulo visível, ajuda e mensagem de erro ligada ao input (acessível).
// type="password" ganha o botão de mostrar/esconder.
export function Campo({ rotulo, erro, ajuda, className = '', type, ...resto }: Props) {
  const id = useId()
  const [mostrar, setMostrar] = useState(false)
  const senha = type === 'password'
  const descricao = erro ? `${id}-erro` : ajuda ? `${id}-ajuda` : undefined
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-texto">{rotulo}</label>
      <div className="relative">
        <input
          id={id}
          type={senha && mostrar ? 'text' : type}
          aria-invalid={Boolean(erro)}
          aria-describedby={descricao}
          className={`h-[52px] w-full rounded-md border bg-superficie px-4 text-texto outline-none transition-colors placeholder:text-texto-fraco focus:border-texto ${senha ? 'pr-12' : ''} ${erro ? 'border-erro' : 'border-borda'} ${className}`}
          {...resto}
        />
        {senha ? (
          <button
            type="button"
            onClick={() => setMostrar((m) => !m)}
            aria-label={mostrar ? 'Esconder senha' : 'Mostrar senha'}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-texto-suave"
          >
            {mostrar ? <EyeOff size={20} strokeWidth={1.75} /> : <Eye size={20} strokeWidth={1.75} />}
          </button>
        ) : null}
      </div>
      {erro ? <p id={`${id}-erro`} className="text-sm text-erro">{erro}</p>
        : ajuda ? <p id={`${id}-ajuda`} className="text-sm text-texto-suave">{ajuda}</p> : null}
    </div>
  )
}
