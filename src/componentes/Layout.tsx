import type { ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { ArrowLeft, Building2, CirclePlus, PencilLine, Plus, ReceiptText, Settings } from 'lucide-react'

type Props = { children: ReactNode; abas?: boolean; rolagem?: boolean }

// Moldura do app: coluna de celular (no computador fica centralizada), barra de abas embaixo.
// A tela inteira tem a altura da janela; quem rola é só o conteúdo.
export function Layout({ children, abas = true, rolagem = true }: Props) {
  return (
    <div className="mx-auto flex h-[var(--altura-visivel)] w-full max-w-[440px] flex-col bg-fundo min-[480px]:border-x min-[480px]:border-borda">
      <main className={`sem-barra flex min-h-0 flex-1 flex-col ${rolagem ? 'overflow-y-auto overscroll-contain [&>*]:shrink-0' : 'overflow-hidden'}`}>{children}</main>
      {abas ? <BarraAbas /> : null}
    </div>
  )
}

const ABAS = [
  { para: '/', rotulo: 'Lançar', Icone: CirclePlus },
  { para: '/historico', rotulo: 'Histórico', Icone: ReceiptText },
  { para: '/empresa', rotulo: 'Empresa', Icone: Building2 },
  { para: '/ajustes', rotulo: 'Ajustes', Icone: Settings },
]

function BarraAbas() {
  return (
    <nav aria-label="Menu" className="shrink-0 border-t border-borda bg-fundo pb-[env(safe-area-inset-bottom)]">
      <ul className="grid h-[var(--barra-abas)] grid-cols-4">
        {ABAS.map(({ para, rotulo, Icone }) => (
          <li key={para}>
            <NavLink
              to={para}
              end={para === '/'}
              replace
              className={({ isActive }) => `flex h-full flex-col items-center justify-center gap-1 text-[12px] transition-colors ${isActive ? 'font-semibold text-texto' : 'text-texto-suave'}`}
            >
              {({ isActive }) => (
                <>
                  <Icone size={24} strokeWidth={isActive ? 2 : 1.6} />
                  {rotulo}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

// Cabeçalho das telas com título grande (Histórico de lançamentos, Empresa, Ajustes).
export function Titulo({ children, direita }: { children: ReactNode; direita?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3 px-5 pt-[max(env(safe-area-inset-top),20px)] pb-1">
      <h1 className="pt-3 font-titulo text-[28px] leading-[1.15]">{children}</h1>
      {direita}
    </div>
  )
}

// Corpo das telas com abas: seções a 32px uma da outra, 20px nas laterais e o mesmo respiro no fim.
export function Pagina({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`flex flex-col gap-secao px-lado pt-6 pb-fim ${className}`}>{children}</div>
}

// Tela de um assunto da Empresa (caixa, meta, resumo do mês...): voltar, título e o corpo na mesma escala.
// Com "acao", um botão de adicionar fica à direita do voltar (como nas listas dos apps de banco).
export function TelaDetalhe({ titulo, voltar = '/empresa', acao, children }: { titulo: string; voltar?: string; acao?: { rotulo: string; fazer: () => void; editar?: boolean }; children: ReactNode }) {
  return (
    <Layout>
      <div className="flex items-center justify-between">
        <Voltar para={voltar} />
        {acao ? (
          <button onClick={acao.fazer} className="mt-[max(env(safe-area-inset-top),8px)] mr-2 flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[15px] font-semibold active:bg-destaque-suave">
            {acao.editar ? <PencilLine size={17} strokeWidth={1.9} /> : <Plus size={18} strokeWidth={2} />}
            {acao.rotulo}
          </button>
        ) : null}
      </div>
      <h1 className="px-lado pt-1 font-titulo text-[28px] leading-[1.15] break-words">{titulo}</h1>
      <Pagina>{children}</Pagina>
    </Layout>
  )
}

// Cabeçalho com voltar (telas de passo a passo).
export function Voltar({ para, rotulo = 'Voltar', aoVoltar }: { para?: string; rotulo?: string; aoVoltar?: () => void }) {
  const navegar = useNavigate()
  return (
    <div className="px-3 pt-[max(env(safe-area-inset-top),8px)]">
      <button
        onClick={() => (aoVoltar ? aoVoltar() : para ? navegar(para, { replace: true }) : navegar(-1))}
        aria-label={rotulo}
        className="flex size-11 items-center justify-center rounded-full text-texto active:bg-destaque-suave"
      >
        <ArrowLeft size={22} strokeWidth={1.75} />
      </button>
    </div>
  )
}
