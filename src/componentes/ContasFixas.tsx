import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ChevronRight, UsersRound, X } from 'lucide-react'
import { Folha } from './Folha'
import { Botao } from './Botao'
import { Campo } from './Campo'
import { Avatar, Cartao, Chip, Interruptor, Segmentado } from './Basicos'
import { EntradaValor } from './EntradaValor'
import { useAviso } from './Avisos'
import { useLoja } from '../estado/Loja'
import { contaDoFuncionario, contasVisiveis, custosFixosDoMes, ehFuncionario, nomeFuncionario, type Ocorrencia } from '../dados/contas'
import { categoriasDo, nomeCategoria } from '../dados/categorias'
import { dataCurta, diaNoMes, hoje as hojeISO, mesDe, nomeMes, somarMeses } from '../dados/datas'
import { primeiroNome, reais, reaisDoTipo } from '../dados/formatar'
import type { ContaFixa, NovaContaFixa } from '../dados/tipos'

// Lista das contas fixas (tela Contas fixas) ou dos funcionários (tela Funcionários), com o total por mês.
// Funcionário = conta fixa da categoria Funcionários. Só quem cadastrou altera ou encerra; os dois veem tudo.
// O botão de adicionar fica no topo da tela (TelaDetalhe); "nova" abre o cadastro.
export function CartaoContasFixas({ funcionarios = false, nova, fecharNova }: { funcionarios?: boolean; nova: boolean; fecharNova: () => void }) {
  const { contasFixas, socios, podeAlterar } = useLoja()
  const navegar = useNavigate()
  const atual = mesDe(hojeISO())
  const [editando, setEditando] = useState<ContaFixa | 'nova' | null>(null)
  const [vendo, setVendo] = useState<ContaFixa | null>(null)
  const visiveis = contasVisiveis(contasFixas, atual)
  const lista = visiveis.filter((c) => ehFuncionario(c) === funcionarios)
  const salarios = visiveis.filter(ehFuncionario)
  // Contas fixas: o total do mês continua somando os salários (a linha Funcionários mostra a parte deles).
  const total = funcionarios ? custosFixosDoMes(contasFixas.filter(ehFuncionario), atual) : custosFixosDoMes(contasFixas, atual)
  const totalSalarios = custosFixosDoMes(contasFixas.filter(ehFuncionario), atual)
  const vazio = lista.length === 0 && (funcionarios || salarios.length === 0)

  return (
    <>
      <Cartao className="flex flex-col">
        {vazio ? (
          <p className="pb-1 text-[15px] text-texto-suave">
            {funcionarios ? 'Cadastre o salário uma vez e o app lança no dia.' : 'Aluguel, luz, internet e o que mais se repete todo mês. Cadastre uma vez e o app lança no dia.'}
          </p>
        ) : (
          <>
            <div className="flex items-baseline justify-between gap-3 border-b border-borda/70 pb-3">
              <span className="text-texto-suave">Por mês</span>
              <span className="numeros text-[20px] font-semibold text-saida">{reais(total)}</span>
            </div>
            <ul>
              {lista.map((c) => {
                const socio = socios.find((s) => s.id === c.socioId)
                const detalhe = c.inicio > atual ? `Começa em ${nomeMes(c.inicio, false).toLowerCase()}`
                  : c.fim === atual ? `${funcionarios ? 'Último' : 'Última'} em ${nomeMes(atual, false).toLowerCase()}`
                    : `Dia ${c.dia}${c.valorVaria ? ' · valor muda' : ''}`
                return (
                  <li key={c.id} className="border-b border-borda/60 last:border-b-0">
                    <button onClick={() => (podeAlterar(c) ? setEditando(c) : setVendo(c))} className="flex w-full items-start gap-3 py-3 text-left active:opacity-60">
                      {funcionarios ? null : <Avatar socio={socio} socios={socios} tamanho={36} />}
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 text-[16px] leading-snug break-words">{funcionarios ? nomeFuncionario(c) : c.nome}</span>
                        <span className="block text-[14px] leading-snug text-texto-suave">{detalhe}</span>
                      </span>
                      <span className="numeros shrink-0 text-[16px] leading-snug font-medium whitespace-nowrap text-saida">{reaisDoTipo(c.valor, 'saida')}</span>
                    </button>
                  </li>
                )
              })}
              {!funcionarios && salarios.length > 0 ? (
                <li>
                  <button onClick={() => navegar('/empresa/funcionarios')} className="flex w-full items-start gap-3 py-3 text-left active:opacity-60">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-destaque-suave text-texto-suave"><UsersRound size={18} strokeWidth={1.75} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-[16px] leading-snug">Funcionários</span>
                      <span className="block text-[14px] leading-snug text-texto-suave">{salarios.length === 1 ? '1 salário' : `${salarios.length} salários`}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1">
                      <span className="numeros text-[16px] leading-snug font-medium whitespace-nowrap text-saida">{reaisDoTipo(totalSalarios, 'saida')}</span>
                      <ChevronRight size={18} strokeWidth={1.75} className="-mr-1 text-texto-fraco" />
                    </span>
                  </button>
                </li>
              ) : null}
            </ul>
          </>
        )}
      </Cartao>
      <FolhaContaFixa conta={editando ?? (nova ? 'nova' : null)} fechar={() => { setEditando(null); fecharNova() }} funcionario={funcionarios} />
      <SoVerConta conta={vendo} fechar={() => setVendo(null)} />
    </>
  )
}

// Adicionar ou editar: primeiro o valor (no teclado do app), depois o resto. Editar vale dali para a frente.
// Funcionário: o mesmo cadastro, só com nome, salário, dia e quando começa (lança sozinho, como "Salário <nome>").
export function FolhaContaFixa({ conta, fechar, funcionario = false }: { conta: ContaFixa | 'nova' | null; fechar: () => void; funcionario?: boolean }) {
  const rotulo = funcionario ? (conta === 'nova' ? 'Novo funcionário' : 'Editar funcionário') : conta === 'nova' ? 'Nova conta fixa' : 'Editar conta fixa'
  return (
    <Folha aberta={conta !== null} fechar={fechar} cheia rotulo={rotulo}>
      {conta ? <ConteudoConta key={conta === 'nova' ? 'nova' : conta.id} conta={conta === 'nova' ? null : conta} fechar={fechar} funcionario={funcionario} /> : null}
    </Folha>
  )
}

function ConteudoConta({ conta, fechar, funcionario }: { conta: ContaFixa | null; fechar: () => void; funcionario: boolean }) {
  const { salvarContaFixa, encerrarContaFixa } = useLoja()
  const aviso = useAviso()
  const h = hojeISO()
  const atual = mesDe(h)
  const proximo = somarMeses(atual, 1)
  const [passo, setPasso] = useState<'valor' | 'detalhes' | 'dia' | 'encerrar'>(conta ? 'detalhes' : 'valor')
  const [valor, setValor] = useState(conta?.valor ?? 0)
  const [nome, setNome] = useState(conta ? (funcionario ? nomeFuncionario(conta) : conta.nome) : '')
  const [categoria, setCategoria] = useState<string | null>(conta?.categoria ?? null)
  const [dia, setDia] = useState(conta?.dia ?? Number(h.slice(8, 10)))
  const [inicioEscolhido, setInicio] = useState<string | null>(null)
  const [valorVaria, setValorVaria] = useState(conta?.valorVaria ?? false)
  const [lancarEscolhido, setLancar] = useState<boolean | null>(conta ? conta.lancarSozinho : null)
  const [enviando, setEnviando] = useState(false)
  // Se o dia deste mês já passou, o padrão é começar no mês que vem (para não lançar o que já foi pago).
  const inicio = inicioEscolhido ?? (diaNoMes(atual, dia) < h ? proximo : atual)
  const lancarSozinho = lancarEscolhido ?? !valorVaria
  const valido = valor > 0 && nome.trim().length > 0

  const salvar = async () => {
    if (!valido) return
    setEnviando(true)
    const dados: NovaContaFixa = funcionario
      ? { nome: contaDoFuncionario(nome), valor, categoria: 'funcionarios', dia, inicio: conta?.inicio ?? inicio, valorVaria: false, lancarSozinho: true }
      : { nome: nome.trim(), valor, categoria, dia, inicio: conta?.inicio ?? inicio, valorVaria, lancarSozinho }
    const ok = await salvarContaFixa(dados, conta?.id)
    setEnviando(false)
    if (!ok) return
    fechar()
    aviso(funcionario ? (conta ? 'Funcionário alterado' : 'Funcionário cadastrado') : conta ? 'Conta fixa alterada' : 'Conta fixa cadastrada')
  }

  const encerrar = async () => {
    if (!conta) return
    if (!(await encerrarContaFixa(conta.id))) return
    fechar()
    aviso(funcionario ? 'Funcionário desligado' : 'Conta fixa encerrada')
  }

  const topo = (titulo: string, voltar?: () => void) => (
    <div className="flex h-14 shrink-0 items-center justify-between px-3 pt-[env(safe-area-inset-top)]">
      <button onClick={voltar ?? fechar} aria-label={voltar ? 'Voltar' : 'Fechar'} className="flex size-11 items-center justify-center rounded-full active:bg-destaque-suave">
        {voltar ? <ArrowLeft size={22} strokeWidth={1.75} /> : <X size={22} strokeWidth={1.75} />}
      </button>
      <h2 className="text-[17px] font-semibold">{titulo}</h2>
      <span className="size-11" />
    </div>
  )

  if (passo === 'valor') {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        {topo(conta ? (funcionario ? 'Salário' : 'Valor') : funcionario ? 'Novo funcionário' : 'Nova conta fixa', conta ? () => setPasso('detalhes') : undefined)}
        <div className="flex min-h-0 flex-auto flex-col px-lado pb-[max(env(safe-area-inset-bottom),12px)]">
          <p className="text-center text-texto-suave">{conta ? 'Vale dali para a frente. Os meses já lançados não mudam.' : funcionario ? 'Quanto é o salário por mês?' : 'Quanto é por mês? Se o valor muda, coloque o de costume.'}</p>
          <EntradaValor inicial={valor || undefined} aoMudar={setValor} cor="saida" substituir />
          <div className="pt-3">
            <Botao disabled={valor <= 0} onClick={() => setPasso('detalhes')}>{conta ? 'Pronto' : 'Continuar'}</Botao>
          </div>
        </div>
      </div>
    )
  }

  if (passo === 'dia') {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        {topo(funcionario ? 'Dia do pagamento' : 'Dia do mês', () => setPasso('detalhes'))}
        <div className="px-lado">
          <div className="grid grid-cols-7 gap-1.5" role="radiogroup" aria-label="Dia do mês">
            {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
              <button
                key={d}
                role="radio"
                aria-checked={d === dia}
                onClick={() => { setDia(d); setPasso('detalhes') }}
                className={`numeros flex aspect-square items-center justify-center rounded-full text-[16px] ${d === dia ? 'bg-destaque font-semibold text-destaque-texto' : 'active:bg-destaque-suave'}`}
              >
                {d}
              </button>
            ))}
          </div>
          <p className="pt-4 text-sm text-texto-suave">Dia 29, 30 ou 31 cai no último dia nos meses mais curtos.</p>
        </div>
      </div>
    )
  }

  if (passo === 'encerrar' && conta) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        {topo(funcionario ? 'Desligar' : 'Encerrar', () => setPasso('detalhes'))}
        <div className="flex flex-1 flex-col px-lado pb-[max(env(safe-area-inset-bottom),16px)]">
          <h3 className="pt-2 font-titulo text-[26px] leading-tight">{funcionario ? 'Desligar' : 'Encerrar'} {funcionario ? nomeFuncionario(conta) : conta.nome}?</h3>
          <p className="mt-2 text-texto-suave">Não lança mais a partir de {nomeMes(proximo, false).toLowerCase()}. O que já foi lançado fica como está.</p>
          <div className="mt-auto flex flex-col gap-3 pt-8">
            <Botao onClick={() => void encerrar()}>{funcionario ? 'Desligar' : 'Encerrar'}</Botao>
            <Botao variante="secundario" onClick={() => setPasso('detalhes')}>Cancelar</Botao>
          </div>
        </div>
      </div>
    )
  }

  const jaVenceu = !conta && inicio === atual && diaNoMes(atual, dia) <= h
  return (
    <div className="detalhes-fixa flex min-h-0 flex-1 flex-col" data-aviso={jaVenceu && !funcionario ? true : undefined}>
      {topo(funcionario ? (conta ? 'Editar funcionário' : 'Novo funcionário') : conta ? 'Editar conta fixa' : 'Nova conta fixa', conta ? undefined : () => setPasso('valor'))}
      <div className="sem-barra flex min-h-0 flex-1 flex-col gap-item overflow-y-auto px-lado pb-item">
        <button onClick={() => setPasso('valor')} className="flex min-h-14 items-center justify-between gap-3 rounded-md border border-borda bg-superficie px-4 text-left active:bg-destaque-suave">
          <span className="text-texto-suave">{funcionario ? 'Salário por mês' : 'Valor por mês'}</span>
          <span className="flex items-center gap-1">
            <span className="numeros text-[17px] font-semibold text-saida">{reais(valor)}</span>
            <ChevronRight size={18} strokeWidth={1.75} className="text-texto-fraco" />
          </span>
        </button>
        <Campo rotulo="Nome" placeholder={funcionario ? 'Ex.: Fernando' : 'Ex.: Aluguel do galpão'} autoCapitalize={funcionario ? 'words' : 'sentences'} value={nome} onChange={(e) => setNome(e.target.value)} maxLength={funcionario ? 50 : 60} />
        {funcionario ? null : (
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-medium">Categoria</p>
            {/* Funcionários têm a tela deles; retirada não é conta. */}
            <div className="sem-barra -mx-lado flex gap-2 overflow-x-auto px-lado py-px" role="group" aria-label="Categoria">
              {categoriasDo('saida').filter((c) => c.id !== 'retirada' && c.id !== 'funcionarios').map((c) => (
                <Chip key={c.id} ativo={categoria === c.id} onClick={() => setCategoria(categoria === c.id ? null : c.id)}>{c.nome}</Chip>
              ))}
            </div>
          </div>
        )}
        <button onClick={() => setPasso('dia')} className="flex min-h-14 items-center justify-between gap-3 rounded-md border border-borda bg-superficie px-4 text-left active:bg-destaque-suave">
          <span className="text-texto-suave">{funcionario ? 'Dia do pagamento' : 'Dia do mês'}</span>
          <span className="flex items-center gap-1">
            <span className="text-[17px] font-medium">Dia {dia}</span>
            <ChevronRight size={18} strokeWidth={1.75} className="text-texto-fraco" />
          </span>
        </button>
        {conta ? null : (
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-medium">Começa em</p>
            <Segmentado
              rotulo="Começa em"
              valor={inicio}
              mudar={setInicio}
              opcoes={[{ valor: atual, rotulo: nomeMes(atual, false) }, { valor: proximo, rotulo: nomeMes(proximo, false) }]}
            />
            {jaVenceu ? (
              <p className="text-sm text-texto-suave">
                O dia {dia} de {nomeMes(atual, false).toLowerCase()} já chegou: {lancarSozinho ? 'entra hoje como lançamento.' : 'fica a pagar até você marcar como pago.'}
              </p>
            ) : null}
          </div>
        )}
        {funcionario ? null : (
          <div className="flex flex-col">
            <Interruptor ligado={valorVaria} mudar={setValorVaria} rotulo="Valor muda todo mês" ajuda="Como luz e água. Você confirma o valor ao pagar." />
            <Interruptor ligado={lancarSozinho} mudar={setLancar} rotulo="Lançar sozinho no dia" ajuda="Vira uma saída no seu nome, no dia." />
          </div>
        )}
        {conta ? <Botao variante="texto" className="self-center text-erro!" onClick={() => setPasso('encerrar')}>{funcionario ? 'Desligar' : 'Encerrar conta fixa'}</Botao> : null}
      </div>
      <div className="shrink-0 border-t border-borda/70 px-lado pt-3 pb-[max(env(safe-area-inset-bottom),12px)]">
        <Botao disabled={!valido} carregando={enviando} onClick={() => void salvar()}>Salvar</Botao>
      </div>
    </div>
  )
}

// Conta da outra pessoa: só para ver.
function SoVerConta({ conta, fechar }: { conta: ContaFixa | null; fechar: () => void }) {
  const { socios } = useLoja()
  const quem = socios.find((s) => s.id === conta?.socioId)
  const nome = primeiroNome(quem?.nome ?? '')
  const funcionario = conta ? ehFuncionario(conta) : false
  const linhas: [string, string][] = !conta ? [] : funcionario ? [
    ['Salário por mês', reais(conta.valor)],
    ['Dia do pagamento', `Dia ${conta.dia}`],
    ['Cadastrado por', nome],
  ] : [
    ['Valor por mês', reais(conta.valor)],
    ['Dia', `Dia ${conta.dia}`],
    ['Categoria', nomeCategoria(conta.categoria)],
    ['No dia', conta.lancarSozinho ? 'Lança sozinho' : 'Confirma o valor ao pagar'],
    ['Cadastrada por', nome],
  ]
  return (
    <Folha aberta={Boolean(conta)} fechar={fechar} titulo={conta ? (funcionario ? nomeFuncionario(conta) : conta.nome) : undefined}>
      <dl className="flex flex-col pt-1">
        {linhas.map(([rotulo, valor]) => (
          <div key={rotulo} className="flex items-baseline justify-between gap-4 border-b border-borda/70 py-3 last:border-b-0">
            <dt className="shrink-0 text-texto-suave">{rotulo}</dt>
            <dd className={`min-w-0 text-right ${rotulo.endsWith('por mês') ? 'numeros font-medium text-saida' : ''}`}>{valor}</dd>
          </div>
        ))}
      </dl>
      <p className="pt-3 pb-2 text-[15px] text-texto-suave">{funcionario ? `Só ${nome} pode alterar ou desligar.` : `Só ${nome} pode alterar ou encerrar esta conta.`}</p>
    </Folha>
  )
}

// Conta fixa a pagar (ou atrasada): confirma ou troca o valor e marca como paga. Qualquer um dos dois
// pode marcar (a saída fica no nome de quem marcou); só quem cadastrou pula o mês.
export function FolhaPagarFixa({ ocorrencia, fechar }: { ocorrencia: Ocorrencia | null; fechar: () => void }) {
  return (
    <Folha aberta={Boolean(ocorrencia)} fechar={fechar} titulo={ocorrencia?.conta.nome}>
      {ocorrencia ? <ConteudoPagar key={`${ocorrencia.conta.id}${ocorrencia.mes}`} o={ocorrencia} fechar={fechar} /> : null}
    </Folha>
  )
}

function ConteudoPagar({ o, fechar }: { o: Ocorrencia; fechar: () => void }) {
  const { pagarContaFixa, pularContaFixa, podeAlterar } = useLoja()
  const aviso = useAviso()
  const h = hojeISO()
  const [valor, setValor] = useState(o.conta.valor)
  const [pulando, setPulando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const mes = nomeMes(o.mes, false).toLowerCase()

  const pagar = async () => {
    if (valor <= 0) return
    setEnviando(true)
    const ok = await pagarContaFixa(o, valor)
    setEnviando(false)
    if (!ok) return
    fechar()
    aviso(`${o.conta.nome} de ${mes} marcada como paga`)
  }
  const pular = async () => {
    if (!(await pularContaFixa(o))) return
    fechar()
    aviso(`${o.conta.nome} de ${mes} fica de fora`)
  }

  if (pulando) {
    return (
      <div className="flex flex-col pt-1">
        <p className="text-texto-suave">A conta de {mes} sai dos próximos dias e não volta. Os outros meses continuam.</p>
        <div className="flex flex-col gap-3 pt-6">
          <Botao onClick={() => void pular()}>Não paguei {mes}</Botao>
          <Botao variante="secundario" onClick={() => setPulando(false)}>Cancelar</Botao>
        </div>
      </div>
    )
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <p className={`pt-0.5 text-[15px] ${o.data < h ? 'font-semibold text-atrasado' : 'text-texto-suave'}`}>
        {o.data < h ? `Atrasada · venceu em ${dataCurta(o.data)}` : o.data === h ? 'Vence hoje' : `Vence em ${dataCurta(o.data)}`}
      </p>
      <EntradaValor inicial={o.conta.valor} aoMudar={setValor} cor="saida" substituir />
      <div className="flex flex-col gap-1 pt-3">
        <Botao disabled={valor <= 0} carregando={enviando} onClick={() => void pagar()}>Marcar como pago</Botao>
        {podeAlterar(o.conta) ? <Botao variante="texto" className="self-center" onClick={() => setPulando(true)}>Não paguei este mês</Botao> : null}
      </div>
    </div>
  )
}
