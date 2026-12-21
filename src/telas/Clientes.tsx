import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { TelaDetalhe } from '../componentes/Layout'
import { Cartao, Grupo, LinhaLista, Lista } from '../componentes/Basicos'
import { Botao } from '../componentes/Botao'
import { Vazio } from '../componentes/Estados'
import { Folha } from '../componentes/Folha'
import { Campo } from '../componentes/Campo'
import { LinhaLancamento } from '../componentes/LinhaLancamento'
import { EditarLancamento } from '../componentes/EditarLancamento'
import { FolhaRenomearCliente } from '../componentes/Clientes'
import { useAviso } from '../componentes/Avisos'
import { useLoja } from '../estado/Loja'
import { porCliente, resumoCliente, type LinhaCliente } from '../dados/contas'
import { hoje as hojeISO } from '../dados/datas'
import { corDoValor, porcentagem, reais, reaisComSinal } from '../dados/formatar'
import type { Cliente, Lancamento } from '../dados/tipos'

// Clientes com o lucro de cada um (o de movimento mais recente primeiro). Concluído sai da lista principal
// e continua nas contas, em "Concluídos".
export function Clientes() {
  const { lancamentos, clientes } = useLoja()
  const navegar = useNavigate()
  const [novo, setNovo] = useState(false)
  const [verConcluidos, setVerConcluidos] = useState(false)
  const hoje = hojeISO()
  const linhas = porCliente(lancamentos, clientes, hoje)
  const ativos = linhas.filter((l) => !l.cliente.concluidoEm)
  const concluidos = linhas.filter((l) => l.cliente.concluidoEm)
  const abrir = (c: Cliente) => navegar(`/empresa/clientes/${c.id}`)

  return (
    <TelaDetalhe titulo="Clientes" acao={{ rotulo: 'Novo cliente', fazer: () => setNovo(true) }}>
      {clientes.length === 0 ? (
        <Vazio
          titulo="Nenhum cliente ainda"
          explicacao="Escolha o cliente ao lançar o sinal, o pagamento e o material do serviço para ver quanto cada um deu de lucro."
          acao={<Botao onClick={() => setNovo(true)}>Novo cliente</Botao>}
        />
      ) : (
        <>
          <Cartao className="flex flex-col py-2">
            {ativos.length === 0 ? <p className="py-2 text-[15px] text-texto-suave">Todos os clientes estão concluídos.</p> : (
              <ul>
                {ativos.map((l) => (
                  <li key={l.cliente.id} className="border-b border-borda/60 last:border-b-0">
                    <LinhaDoCliente linha={l} abrir={() => abrir(l.cliente)} />
                  </li>
                ))}
              </ul>
            )}
            {concluidos.length > 0 && !verConcluidos ? (
              <div className="border-t border-borda/60">
                <LinhaLista rotulo="Concluídos" valor={String(concluidos.length)} abrir={() => setVerConcluidos(true)} />
              </div>
            ) : null}
          </Cartao>
          {concluidos.length > 0 && verConcluidos ? (
            <Grupo titulo="Concluídos">
              <Cartao className="py-2">
                <ul>
                  {concluidos.map((l) => (
                    <li key={l.cliente.id} className="border-b border-borda/60 last:border-b-0">
                      <LinhaDoCliente linha={l} abrir={() => abrir(l.cliente)} />
                    </li>
                  ))}
                </ul>
              </Cartao>
            </Grupo>
          ) : null}
        </>
      )}
      <FolhaNovoCliente aberta={novo} fechar={() => setNovo(false)} criado={abrir} />
    </TelaDetalhe>
  )
}

function LinhaDoCliente({ linha, abrir }: { linha: LinhaCliente; abrir: () => void }) {
  const detalhe = linha.margem !== null ? `${porcentagem(linha.margem)} de margem` : linha.quantidade === 0 ? 'Sem lançamentos' : 'Sem entradas'
  return (
    <button onClick={abrir} className="flex w-full items-start gap-3 py-2.5 text-left active:opacity-60">
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-[16px] leading-snug break-words">{linha.cliente.nome}</span>
        <span className="block text-[14px] leading-snug text-texto-suave">{detalhe}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1">
        <span className={`numeros text-[16px] leading-snug font-medium whitespace-nowrap ${corDoValor(linha.lucro)}`}>{reaisComSinal(linha.lucro)}</span>
        <ChevronRight size={18} strokeWidth={1.75} className="-mr-1 text-texto-fraco" />
      </span>
    </button>
  )
}

function FolhaNovoCliente({ aberta, fechar, criado }: { aberta: boolean; fechar: () => void; criado: (c: Cliente) => void }) {
  return (
    <Folha aberta={aberta} fechar={fechar} titulo="Novo cliente">
      {aberta ? <NovoClienteForm fechar={fechar} criado={criado} /> : null}
    </Folha>
  )
}

function NovoClienteForm({ fechar, criado }: { fechar: () => void; criado: (c: Cliente) => void }) {
  const { criarCliente } = useLoja()
  const [nome, setNome] = useState('')
  const [enviando, setEnviando] = useState(false)
  return (
    <form
      className="flex flex-col gap-6 pt-3"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!nome.trim()) return
        setEnviando(true)
        const c = await criarCliente(nome)
        setEnviando(false)
        if (!c) return
        fechar()
        criado(c)
      }}
    >
      <Campo rotulo="Nome do cliente" placeholder="Ex.: Ana" autoFocus autoCapitalize="words" maxLength={60} value={nome} onChange={(e) => setNome(e.target.value)} />
      <Botao type="submit" disabled={!nome.trim()} carregando={enviando}>Salvar</Botao>
    </form>
  )
}

// Um cliente: entrou, gastou, lucro e margem, a receber e os lançamentos dele (das duas pessoas).
export function ClienteDetalhe() {
  const { id } = useParams()
  const { lancamentos, clientes, socios, salvarCliente } = useLoja()
  const aviso = useAviso()
  const [aberto, setAberto] = useState<Lancamento | null>(null)
  const [renomeando, setRenomeando] = useState<Cliente | null>(null)
  const hoje = hojeISO()
  const cliente = clientes.find((c) => c.id === id)

  if (!cliente) {
    return (
      <TelaDetalhe titulo="Cliente" voltar="/empresa/clientes">
        <Vazio titulo="Cliente não encontrado" explicacao="Volte para a lista de clientes." />
      </TelaDetalhe>
    )
  }

  const r = resumoCliente(lancamentos, cliente.id, hoje)
  const lista = lancamentos
    .filter((l) => l.clienteId === cliente.id)
    .sort((a, b) => b.data.localeCompare(a.data) || b.criadoEm.localeCompare(a.criadoEm))
  const concluir = async () => {
    const concluidoEm = cliente.concluidoEm ? null : new Date().toISOString()
    if (await salvarCliente({ ...cliente, concluidoEm })) aviso(concluidoEm ? `${cliente.nome} concluído` : `${cliente.nome} voltou para a lista`)
  }

  return (
    <TelaDetalhe titulo={cliente.nome} voltar="/empresa/clientes">
      <Cartao className="flex flex-col gap-3">
        <div className="flex flex-col">
          <span className="text-[15px] text-texto-suave">Lucro</span>
          <span className={`numeros text-[28px] leading-tight font-semibold ${corDoValor(r.lucro)}`}>{reaisComSinal(r.lucro)}</span>
          {r.margem !== null ? <span className="text-[14px] text-texto-suave">{porcentagem(r.margem)} de margem</span> : null}
        </div>
        <div className="flex flex-col gap-3 border-t border-borda/70 pt-3">
          <Linha rotulo="Entrou" valor={reais(r.entrou)} cor="text-entrada" />
          <Linha rotulo="Gastou" valor={reais(r.gastou)} cor="text-saida" />
          {r.aReceber > 0 ? <Linha rotulo="A receber" valor={reais(r.aReceber)} cor="text-aviso" /> : null}
        </div>
      </Cartao>

      <Grupo titulo="Lançamentos">
        {lista.length === 0 ? (
          <p className="text-[15px] text-texto-suave">Nenhum lançamento com este cliente.</p>
        ) : (
          <ul className="-mt-1 -mb-1.5">
            {lista.map((l) => (
              <li key={l.id}>
                <LinhaLancamento l={l} socios={socios} hoje={hoje} abrir={setAberto} mostrarData semCliente />
              </li>
            ))}
          </ul>
        )}
      </Grupo>

      <Lista>
        <LinhaLista rotulo="Renomear" abrir={() => setRenomeando(cliente)} />
        <LinhaLista rotulo={cliente.concluidoEm ? 'Voltar para a lista' : 'Marcar como concluído'} abrir={() => void concluir()} semSeta />
      </Lista>
      <EditarLancamento lancamento={aberto} fechar={() => setAberto(null)} />
      <FolhaRenomearCliente cliente={renomeando} fechar={() => setRenomeando(null)} />
    </TelaDetalhe>
  )
}

function Linha({ rotulo, valor, cor = '' }: { rotulo: string; valor: string; cor?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-texto-suave">{rotulo}</span>
      <span className={`numeros font-medium ${cor}`}>{valor}</span>
    </div>
  )
}
