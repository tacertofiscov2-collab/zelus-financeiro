import type { ReactNode } from 'react'

// Estados obrigatórios de toda tela que busca ou grava dados: vazio, carregando e erro.

export function Carregando({ texto = 'Carregando…' }: { texto?: string }) {
  return <p role="status" className="py-8 text-center text-texto-suave">{texto}</p>
}

type VazioProps = { titulo: string; explicacao: string; acao?: ReactNode }
export function Vazio({ titulo, explicacao, acao }: VazioProps) {
  return (
    <div className="flex flex-col items-start gap-1.5 py-10 baixa:py-0">
      <p className="font-medium text-texto">{titulo}</p>
      <p className="text-texto-suave">{explicacao}</p>
      {acao ? <div className="mt-4 flex w-full flex-col gap-3">{acao}</div> : null}
    </div>
  )
}

type ErroProps = { mensagem: string; tentarDeNovo?: () => void }
export function Erro({ mensagem, tentarDeNovo }: ErroProps) {
  return (
    <div role="alert" className="flex flex-col items-start gap-2 rounded-md border border-erro/30 p-4">
      <p className="text-texto">{mensagem}</p>
      {tentarDeNovo ? (
        <button onClick={tentarDeNovo} className="min-h-11 text-sm font-semibold text-texto">
          Tentar de novo
        </button>
      ) : null}
    </div>
  )
}
