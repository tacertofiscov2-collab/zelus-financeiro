import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { inicial } from '../dados/formatar'
import { nomeMes } from '../dados/datas'
import type { Socio } from '../dados/tipos'

// Peças pequenas usadas em várias telas.

type SegProps<T extends string> = { opcoes: { valor: T; rotulo: string }[]; valor: T; mudar: (v: T) => void; rotulo: string; largura?: string }
export function Segmentado<T extends string>({ opcoes, valor, mudar, rotulo, largura = 'w-full' }: SegProps<T>) {
  return (
    <div role="radiogroup" aria-label={rotulo} className={`flex rounded-full bg-destaque-suave p-1 ${largura}`}>
      {opcoes.map((o) => {
        const ativo = o.valor === valor
        return (
          <button
            key={o.valor}
            role="radio"
            aria-checked={ativo}
            onClick={() => mudar(o.valor)}
            className={`min-h-9 flex-1 rounded-full px-4 text-[15px] font-medium transition-colors duration-150 ${ativo ? 'bg-superficie text-texto shadow-[var(--sombra)]' : 'text-texto-suave'}`}
          >
            {o.rotulo}
          </button>
        )
      })}
    </div>
  )
}

type ChipProps = { ativo?: boolean; onClick: () => void; children: ReactNode; rotulo?: string; compacto?: boolean }
export function Chip({ ativo = false, onClick, children, rotulo, compacto = false }: ChipProps) {
  return (
    <button
      onClick={onClick}
      aria-pressed={ativo}
      aria-label={rotulo}
      className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border text-[15px] whitespace-nowrap ${compacto ? 'px-3' : 'px-4'} transition-colors duration-150 ${
        ativo ? 'border-destaque bg-destaque text-destaque-texto' : 'border-borda bg-transparent text-texto active:bg-destaque-suave'
      }`}
    >
      {children}
    </button>
  )
}

// Primeira pessoa em tinta, segunda em bege: dá para saber quem lançou sem ler o nome.
type AvatarProps = { socio: Socio | undefined; socios: Socio[]; tamanho?: number }
export function Avatar({ socio, socios, tamanho = 36 }: AvatarProps) {
  const indice = socio ? socios.findIndex((s) => s.id === socio.id) : -1
  const cor = indice === 0 ? 'bg-destaque text-destaque-texto' : indice === 1 ? 'bg-bege text-texto' : 'bg-destaque-suave text-texto-suave'
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-titulo ${cor}`}
      style={{ width: tamanho, height: tamanho, fontSize: tamanho * 0.46 }}
    >
      {socio ? inicial(socio.nome) : '?'}
    </span>
  )
}

type MesProps = { mes: string; mudar: (delta: number) => void; podeAvancar: boolean }
export function SeletorMes({ mes, mudar, podeAvancar }: MesProps) {
  return (
    <div className="flex items-center justify-between">
      <button onClick={() => mudar(-1)} aria-label="Mês anterior" className="-ml-2 flex size-11 items-center justify-center rounded-full text-texto active:bg-destaque-suave">
        <ChevronLeft size={22} strokeWidth={1.75} />
      </button>
      <p className="text-[17px] font-medium" aria-live="polite">{nomeMes(mes)}</p>
      <button
        onClick={() => mudar(1)}
        disabled={!podeAvancar}
        aria-label="Próximo mês"
        className="-mr-2 flex size-11 items-center justify-center rounded-full text-texto active:bg-destaque-suave disabled:opacity-25"
      >
        <ChevronRight size={22} strokeWidth={1.75} />
      </button>
    </div>
  )
}

// Seção de tela: título pequeno e o conteúdo 12px abaixo (escala em tokens.css).
export function Grupo({ titulo, children, direita }: { titulo?: string; children: ReactNode; direita?: ReactNode }) {
  return (
    <section className="flex flex-col gap-titulo">
      {titulo ? (
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[13px] font-semibold tracking-[0.08em] text-texto-suave uppercase">{titulo}</h2>
          {direita}
        </div>
      ) : null}
      <div className="flex flex-col">{children}</div>
    </section>
  )
}

// Cartão: fundo um tom acima do creme, 16px de folga por dentro.
export function Cartao({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-lg bg-superficie p-item ${className}`}>{children}</div>
}

// Liga e desliga (contas fixas).
type InterruptorProps = { ligado: boolean; mudar: (v: boolean) => void; rotulo: string; ajuda?: string }
export function Interruptor({ ligado, mudar, rotulo, ajuda }: InterruptorProps) {
  return (
    <button role="switch" aria-checked={ligado} onClick={() => mudar(!ligado)} className="flex min-h-12 w-full items-center gap-4 text-left">
      <span className="min-w-0 flex-1">
        <span className="block">{rotulo}</span>
        {ajuda ? <span className="block text-sm text-texto-suave">{ajuda}</span> : null}
      </span>
      <span aria-hidden className={`relative h-[30px] w-[50px] shrink-0 rounded-full transition-colors duration-150 ${ligado ? 'bg-destaque' : 'bg-borda-forte'}`}>
        <span className={`absolute top-[3px] size-6 rounded-full bg-superficie shadow-[var(--sombra)] transition-transform duration-150 ${ligado ? 'translate-x-[23px]' : 'translate-x-[3px]'}`} />
      </span>
    </button>
  )
}

// Lista em cartão (agrupada, como em Ajustes): linhas de 56px separadas por um fio.
export function Lista({ children }: { children: ReactNode }) {
  return <div className="flex flex-col rounded-lg bg-superficie px-item">{children}</div>
}

type LinhaProps = { rotulo: string; valor?: string; detalhe?: string; icone?: ReactNode; abrir?: () => void; forte?: boolean; semSeta?: boolean; corValor?: string }
export function LinhaLista({ rotulo, valor, detalhe, icone, abrir, forte = false, semSeta = false, corValor = 'text-texto-suave' }: LinhaProps) {
  const conteudo = (
    <>
      {icone}
      <span className="min-w-0 flex-1">
        <span className={`block ${forte ? 'font-semibold' : ''}`}>{rotulo}</span>
        {detalhe ? <span className="block text-sm text-texto-suave">{detalhe}</span> : null}
      </span>
      {valor ? <span className={`min-w-0 max-w-[60%] truncate text-right ${corValor}`}>{valor}</span> : null}
      {abrir && !semSeta ? <ChevronRight size={18} strokeWidth={1.75} className="shrink-0 text-texto-fraco" /> : null}
    </>
  )
  const classe = 'flex min-h-14 w-full items-center gap-3 border-b border-borda/70 py-2 text-left last:border-b-0'
  return abrir ? <button onClick={abrir} className={`${classe} active:opacity-60`}>{conteudo}</button> : <div className={classe}>{conteudo}</div>
}

// Dado em duas linhas (rótulo pequeno em cima, valor embaixo), para valores longos nas telas de detalhe.
export function LinhaDado({ rotulo, valor, cor = '', abrir }: { rotulo: string; valor: ReactNode; cor?: string; abrir?: () => void }) {
  const conteudo = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] text-texto-suave">{rotulo}</span>
        <span className={`block text-[17px] leading-snug ${cor}`}>{valor}</span>
      </span>
      {abrir ? <ChevronRight size={18} strokeWidth={1.75} className="shrink-0 text-texto-fraco" /> : null}
    </>
  )
  const classe = 'flex min-h-16 w-full items-center gap-3 border-b border-borda/70 py-3 text-left last:border-b-0'
  return abrir ? <button onClick={abrir} className={`${classe} active:opacity-60`}>{conteudo}</button> : <div className={classe}>{conteudo}</div>
}

// Cartão que abre a tela do assunto: título pequeno com seta e o número embaixo.
export function CartaoLink({ titulo, abrir, children, rotulo }: { titulo: string; abrir: () => void; children: ReactNode; rotulo?: string }) {
  return (
    <button onClick={abrir} aria-label={rotulo} className="flex w-full flex-col gap-2 rounded-lg bg-superficie p-item text-left active:opacity-70">
      <span className="flex items-center justify-between gap-3">
        <span className="text-[15px] text-texto-suave">{titulo}</span>
        <ChevronRight size={18} strokeWidth={1.75} className="-mr-1 shrink-0 text-texto-fraco" />
      </span>
      {children}
    </button>
  )
}

// Caixa de marcar redonda (importação).
export function Marcar({ marcado, misto = false }: { marcado: boolean; misto?: boolean }) {
  return (
    <span
      aria-hidden
      className={`inline-flex size-[22px] shrink-0 items-center justify-center rounded-full border transition-colors duration-150 ${
        marcado || misto ? 'border-destaque bg-destaque' : 'border-borda-forte bg-superficie'
      }`}
    >
      {marcado ? (
        <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="var(--destaque-texto)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 6.2 5 8.6l4.5-5" /></svg>
      ) : misto ? (
        <span className="h-[1.8px] w-2.5 rounded bg-destaque-texto" />
      ) : null}
    </span>
  )
}
