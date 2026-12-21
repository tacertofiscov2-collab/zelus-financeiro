import { useState, type FormEvent } from 'react'
import { Check, Plus, UserRound } from 'lucide-react'
import { Folha } from './Folha'
import { Botao } from './Botao'
import { Campo } from './Campo'
import { useLoja } from '../estado/Loja'
import { clientesRecentes } from '../dados/contas'
import type { Cliente } from '../dados/tipos'

// Chip "Cliente" do teclado de lançar: sem cliente, o lançamento é da marcenaria.
export function ChipCliente({ cliente, abrir }: { cliente: Cliente | undefined; abrir: () => void }) {
  return (
    <button
      type="button"
      onClick={abrir}
      aria-label={cliente ? `Cliente: ${cliente.nome}` : 'Escolher cliente'}
      className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[15px] whitespace-nowrap active:bg-destaque-suave ${cliente ? 'border-texto font-medium text-texto' : 'border-borda text-texto'}`}
    >
      <UserRound size={17} strokeWidth={1.75} className={cliente ? '' : 'text-texto-suave'} />
      {cliente ? cliente.nome : 'Cliente'}
    </button>
  )
}

type Props = { aberta: boolean; fechar: () => void; valor: string | null; escolher: (id: string | null) => void }

// Escolher o cliente: novo cliente no topo, depois "Sem cliente" e os clientes (o de movimento mais recente primeiro).
// Concluído não aparece (a não ser o que já está escolhido).
export function FolhaEscolherCliente({ aberta, fechar, valor, escolher }: Props) {
  const [novo, setNovo] = useState(false)
  const sair = () => { setNovo(false); fechar() }
  return (
    <Folha aberta={aberta} fechar={sair} titulo={novo ? 'Novo cliente' : 'Cliente'}>
      {aberta ? (
        novo
          ? <NovoCliente pronto={(c) => { escolher(c.id); sair() }} cancelar={() => setNovo(false)} />
          : <Lista valor={valor} novo={() => setNovo(true)} escolher={(id) => { escolher(id); sair() }} />
      ) : null}
    </Folha>
  )
}

function Lista({ valor, novo, escolher }: { valor: string | null; novo: () => void; escolher: (id: string | null) => void }) {
  const { clientes, lancamentos } = useLoja()
  const lista = clientesRecentes(clientes.filter((c) => !c.concluidoEm || c.id === valor), lancamentos)
  const linha = 'flex min-h-14 w-full items-center gap-3 border-b border-borda/70 text-left active:opacity-60'
  return (
    <ul className="flex flex-col pb-1">
      <li>
        <button onClick={novo} className={`${linha} font-semibold`}>
          <Plus size={20} strokeWidth={2} className="shrink-0" />
          <span className="flex-1">Novo cliente</span>
        </button>
      </li>
      {[{ id: null, nome: 'Sem cliente' }, ...lista].map((c) => (
        <li key={c.id ?? 'sem'}>
          <button onClick={() => escolher(c.id)} aria-pressed={valor === c.id} className={`${linha} ${c.id === null ? 'text-texto-suave' : ''}`}>
            <span className="min-w-0 flex-1 break-words">{c.nome}</span>
            {valor === c.id ? <Check size={20} strokeWidth={2} className="shrink-0 text-texto" /> : null}
          </button>
        </li>
      ))}
    </ul>
  )
}

function NovoCliente({ pronto, cancelar }: { pronto: (c: Cliente) => void; cancelar: () => void }) {
  const { criarCliente } = useLoja()
  const [nome, setNome] = useState('')
  const [enviando, setEnviando] = useState(false)
  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (!nome.trim() || enviando) return
    setEnviando(true)
    const c = await criarCliente(nome)
    setEnviando(false)
    if (c) pronto(c)
  }
  return (
    <form onSubmit={enviar} className="flex flex-col gap-5 pt-2">
      <Campo rotulo="Nome do cliente" placeholder="Ex.: Ana" autoFocus autoCapitalize="words" maxLength={60} value={nome} onChange={(e) => setNome(e.target.value)} />
      <div className="flex flex-col gap-3">
        <Botao type="submit" disabled={!nome.trim()} carregando={enviando}>Salvar</Botao>
        <Botao type="button" variante="secundario" onClick={cancelar}>Voltar</Botao>
      </div>
    </form>
  )
}

// Renomear o cliente (os dois podem).
export function FolhaRenomearCliente({ cliente, fechar }: { cliente: Cliente | null; fechar: () => void }) {
  return (
    <Folha aberta={Boolean(cliente)} fechar={fechar} titulo="Renomear">
      {cliente ? <Renomear key={cliente.id} cliente={cliente} fechar={fechar} /> : null}
    </Folha>
  )
}

function Renomear({ cliente, fechar }: { cliente: Cliente; fechar: () => void }) {
  const { salvarCliente } = useLoja()
  const [nome, setNome] = useState(cliente.nome)
  const [enviando, setEnviando] = useState(false)
  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (!nome.trim()) return
    setEnviando(true)
    const ok = await salvarCliente({ ...cliente, nome })
    setEnviando(false)
    if (ok) fechar()
  }
  return (
    <form onSubmit={enviar} className="flex flex-col gap-6 pt-3">
      <Campo rotulo="Nome do cliente" autoCapitalize="words" maxLength={60} value={nome} onChange={(e) => setNome(e.target.value)} />
      <Botao type="submit" disabled={!nome.trim()} carregando={enviando}>Salvar</Botao>
    </form>
  )
}
