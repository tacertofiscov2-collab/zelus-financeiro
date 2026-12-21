import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, TriangleAlert } from 'lucide-react'
import { TelaDetalhe } from '../componentes/Layout'
import { Avatar, Cartao, Grupo, LinhaDado, LinhaLista, Lista } from '../componentes/Basicos'
import { Botao } from '../componentes/Botao'
import { Vazio } from '../componentes/Estados'
import { LinhaLancamento, LinhaOcorrencia } from '../componentes/LinhaLancamento'
import { EditarLancamento } from '../componentes/EditarLancamento'
import { CartaoContasFixas, FolhaPagarFixa } from '../componentes/ContasFixas'
import { FolhaMeta } from '../componentes/FolhaMeta'
import { BarrasMeses } from '../componentes/BarrasMeses'
import { FolhaSaldo } from '../componentes/FolhaSaldo'
import { BarraMeta } from './Empresa'
import { useLoja } from '../estado/Loja'
import {
  caixaHoje, custosFixosDoMes, folego, margemDeContribuicao, materialSobreEntradas, pontoDeEquilibrio, porCategoria, porSocio,
  projetar, resultadoDoMes, situacaoMeta, sugerirMeta, ultimosMeses, type Ocorrencia,
} from '../dados/contas'
import { nomeCategoria } from '../dados/categorias'
import { dataCurta, diaMes, hoje as hojeISO, mesDe, nomeMes } from '../dados/datas'
import { corDoValor, porcentagem, primeiroNome, reais, reaisComSinal, textoMeses } from '../dados/formatar'
import type { Lancamento } from '../dados/tipos'

// Telas que abrem pelos cartões da Empresa. Os números são os mesmos de antes (DECISOES 015).

export function Caixa() {
  const { lancamentos, empresa, contasFixas, registros } = useLoja()
  const [saldo, setSaldo] = useState(false)
  const hoje = hojeISO()
  const saldoInicial = empresa?.saldoInicial ?? null
  const caixa = caixaHoje(lancamentos, saldoInicial, hoje)
  const meses = folego(caixa, custosFixosDoMes(contasFixas, mesDe(hoje)))
  const em60 = projetar(lancamentos, contasFixas, registros, saldoInicial, hoje, 60)
  const negativo = em60.primeiroNegativo
  return (
    <TelaDetalhe titulo="Caixa">
      <section aria-label="Caixa hoje" className="flex flex-col">
        <p className="text-sm text-texto-suave">Caixa hoje</p>
        <p className={`numeros mt-1 font-titulo text-[44px] leading-none ${caixa < 0 ? 'text-saida' : ''}`}>{caixa < 0 ? '−' : ''}{reais(Math.abs(caixa))}</p>
      </section>
      {negativo ? (
        <div role="alert" className="flex items-start gap-3 rounded-lg bg-atrasado-fundo px-4 py-3 text-atrasado">
          <TriangleAlert size={20} strokeWidth={1.9} className="mt-0.5 shrink-0" />
          <p className="text-[15px] font-medium">
            {negativo.data === hoje ? 'Hoje' : `Em ${diaMes(negativo.data)}`} o caixa fica em <span className="numeros whitespace-nowrap">−{reais(Math.abs(negativo.saldo))}</span>
          </p>
        </div>
      ) : null}
      <Lista>
        <LinhaDado
          rotulo="Saldo inicial"
          valor={saldoInicial ? <><span className="numeros">{reais(saldoInicial.valor)}</span> · desde {dataCurta(saldoInicial.data)}</> : 'Não informado: soma só o que foi lançado'}
          abrir={() => setSaldo(true)}
        />
        {negativo ? null : (
          <LinhaDado
            rotulo="Ponto mais baixo em 60 dias"
            valor={em60.menor.agora ? 'Não fica abaixo do de hoje' : <><span className="numeros">{reais(em60.menor.saldo)}</span> em {diaMes(em60.menor.data)}</>}
          />
        )}
        {meses !== null ? (
          <LinhaDado
            rotulo="Fôlego"
            cor={meses < 1 ? 'font-medium text-atrasado' : ''}
            valor={`${meses < 1 ? 'Menos de 1 mês' : `Dá para ${textoMeses(meses)}`} de contas fixas${meses < 3 ? ' (o bom é de 3 a 6)' : ''}`}
          />
        ) : null}
      </Lista>
      <FolhaSaldo aberta={saldo} fechar={() => setSaldo(false)} />
    </TelaDetalhe>
  )
}

export function MetaTela() {
  const { lancamentos, empresa, contasFixas } = useLoja()
  const [folha, setFolha] = useState<'trocar' | 'nova' | null>(null)
  const hoje = hojeISO()
  const sugestao = sugerirMeta(pontoDeEquilibrio(custosFixosDoMes(contasFixas, mesDe(hoje)), margemDeContribuicao(lancamentos, hoje)))
  const meta = empresa?.meta ?? null
  const s = meta ? situacaoMeta(lancamentos, meta, hoje) : null
  const mesFim = meta ? nomeMes(mesDe(meta.fim), false).toLowerCase() : ''
  return (
    <TelaDetalhe titulo="Meta" acao={s && !s.vencida ? { rotulo: 'Trocar', editar: true, fazer: () => setFolha('trocar') } : undefined}>
      {!meta || !s ? (
        <Vazio
          titulo="Sem meta"
          explicacao="Escolha quanto precisa entrar e até quando."
          acao={<Botao onClick={() => setFolha('nova')}>Definir uma meta</Botao>}
        />
      ) : (
        <>
          <Cartao className="flex flex-col gap-3">
            <BarraMeta entrou={s.entrou} valor={s.valor} parte={s.parte} />
            <p className="flex flex-col">
              <span className={`text-[17px] font-semibold ${s.batida ? 'text-entrada' : ''}`}>
                {s.batida ? 'Meta batida' : s.vencida ? <>Faltaram <span className="numeros">{reais(s.falta)}</span></> : <>Faltam <span className="numeros">{reais(s.falta)}</span></>}
              </span>
              <span className="text-[15px] text-texto-suave">
                {s.vencida ? `O prazo acabou em ${dataCurta(meta.fim)}` : `Vendas de ${dataCurta(meta.inicio)} até ${dataCurta(meta.fim)}`}
              </span>
            </p>
          </Cartao>
          {(s.porMes !== null && s.mesesRestantes > 1) || !s.batida || s.vencida ? <Lista>
            {s.porMes !== null && s.mesesRestantes > 1 ? (
              <LinhaDado rotulo={`Por mês até ${mesFim}`} valor={<span className="numeros">{reais(s.porMes)}</span>} />
            ) : null}
            {!s.vencida && !s.batida ? (
              s.ritmo === 0 ? (
                <LinhaDado rotulo="No ritmo de agora" valor="Ainda não entrou nada" />
              ) : (
                <LinhaDado
                  rotulo={`No ritmo de agora, ${reais(s.ritmo)} por mês`}
                  valor={s.noPrazo ? 'Chega no prazo' : `Chega em ${nomeMes(s.chegaEm!, s.chegaEm!.slice(0, 4) !== hoje.slice(0, 4)).toLowerCase()}`}
                  cor={s.noPrazo ? 'text-entrada' : 'text-atrasado'}
                />
              )
            ) : null}
            {s.vencida ? <LinhaLista rotulo="Criar outra meta" forte abrir={() => setFolha('nova')} /> : null}
          </Lista> : null}
        </>
      )}
      <FolhaMeta aberta={folha !== null} nova={folha === 'nova'} fechar={() => setFolha(null)} sugestao={sugestao} />
    </TelaDetalhe>
  )
}

export function ResumoMes() {
  const { lancamentos, socios, contasFixas } = useLoja()
  const navegar = useNavigate()
  const hoje = hojeISO()
  const mes = mesDe(hoje)
  const nomeDoMes = nomeMes(mes, false).toLowerCase()
  const [todasCategorias, setTodasCategorias] = useState(false)
  const fixos = custosFixosDoMes(contasFixas, mes)
  const margem = margemDeContribuicao(lancamentos, hoje)
  const pe = pontoDeEquilibrio(fixos, margem)
  const doMes = resultadoDoMes(lancamentos, hoje)
  const historico = ultimosMeses(lancamentos, hoje)
  const pessoas = porSocio(lancamentos, socios, mes, hoje)
  const retiradas = pessoas.reduce((s, p) => s + p.retiradas, 0)
  const categorias = porCategoria(lancamentos, mes, 'saida', hoje)
  const material = materialSobreEntradas(lancamentos, mes, hoje)
  const nomes = socios.map((s) => primeiroNome(s.nome)).join(' e ')

  return (
    <TelaDetalhe titulo="Resumo do mês">
      <Grupo titulo={`Resultado de ${nomeDoMes}`}>
        <Cartao className="flex flex-col gap-3">
          <Linha rotulo="Entradas" valor={reais(doMes.atual.entradas)} cor="text-entrada" />
          <Linha rotulo="Saídas" valor={reais(doMes.atual.saidas)} cor="text-saida" />
          <div className="flex items-start justify-between gap-3 border-t border-borda/70 pt-3">
            <span className="font-medium">Lucro</span>
            <span className="flex flex-col items-end">
              <span className={`numeros text-[20px] leading-tight font-semibold ${corDoValor(doMes.atual.lucro)}`}>{reaisComSinal(doMes.atual.lucro)}</span>
              {doMes.atual.margem !== null ? <span className="text-[14px] text-texto-suave">{porcentagem(doMes.atual.margem)} de margem</span> : null}
            </span>
          </div>
          <p className="text-[15px] text-texto-suave">
            Até {diaMes(doMes.ateAnterior)}, {nomeMes(mesDe(doMes.ateAnterior), false).toLowerCase()} teve lucro de{' '}
            <span className={`numeros ${corDoValor(doMes.anterior.lucro)}`}>{reaisComSinal(doMes.anterior.lucro)}</span>. Retiradas e aportes ficam de fora.
          </p>
        </Cartao>
      </Grupo>

      {historico.length > 1 ? (
        <Grupo titulo={historico.length >= 6 ? 'Últimos 6 meses' : 'Últimos meses'}>
          <Cartao>
            <BarrasMeses meses={historico} />
          </Cartao>
        </Grupo>
      ) : null}

      <Grupo titulo="Para onde vai o dinheiro">
        <Cartao className="flex flex-col">
          {categorias.length === 0 ? (
            <p className="text-[15px] text-texto-suave">Sem saídas em {nomeDoMes}.</p>
          ) : (
            <ul className="flex flex-col gap-5">
              {(todasCategorias ? categorias : categorias.slice(0, 4)).map((c) => (
                <li key={c.categoria ?? 'sem'} className="flex flex-col gap-2">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate">{nomeCategoria(c.categoria)}</span>
                    <span className="numeros shrink-0 font-medium">{reais(c.total)} <span className="ml-1 inline-block w-11 text-right text-sm font-normal text-texto-suave">{porcentagem(c.parte)}</span></span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-destaque-suave">
                    <div className="h-full rounded-full bg-saida" style={{ width: `${Math.max(2, c.parte * 100)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
          {categorias.length > 4 ? (
            <Botao variante="texto" className="mt-2 self-start" onClick={() => setTodasCategorias((t) => !t)}>{todasCategorias ? 'Ver menos' : `Ver todas (${categorias.length})`}</Botao>
          ) : null}
          {material !== null && categorias.length > 0 ? (
            <p className={`${categorias.length > 4 ? 'mt-1' : 'mt-4'} border-t border-borda/70 pt-3 text-[15px] text-texto-suave`}>
              Material foi {porcentagem(material)} das entradas de {nomeDoMes}.
            </p>
          ) : null}
        </Cartao>
      </Grupo>

      <Grupo titulo="Para pagar as contas do mês">
        <Cartao>
          {fixos <= 0 ? (
            <div className="flex flex-col items-start gap-1">
              <p className="text-[15px] text-texto-suave">Cadastre as contas fixas para saber quanto precisa entrar por mês.</p>
              <Botao variante="texto" onClick={() => navegar('/empresa/contas-fixas')}>Ver contas fixas</Botao>
            </div>
          ) : !margem.ok ? (
            <p className="text-[15px] text-texto-suave">
              {margem.motivo === 'sem_dados' ? 'Aparece depois do primeiro mês com entradas.' : 'As saídas com material e obra estão maiores que as entradas.'}
            </p>
          ) : (
            <div className="flex flex-col gap-1">
              <p className="text-texto-suave">Precisa entrar</p>
              <p className="numeros text-[26px] leading-tight font-semibold text-entrada">{reais(pe!)}</p>
              <p className="mt-2 text-[15px] text-texto-suave">
                São {reais(fixos)} de contas fixas. De cada R$ 100 que entram, sobram R$ {Math.round(margem.margem * 100)} depois de material e obra.
              </p>
            </div>
          )}
        </Cartao>
      </Grupo>

      <Grupo titulo={nomes || 'Quem lança'}>
        <Cartao className="flex flex-col">
          <ul>
            {pessoas.map((p) => (
              <li key={p.socio.id} className="border-b border-borda/60 last:border-b-0">
                <button onClick={() => navegar(`/empresa/lancamentos?socio=${p.socio.id}`)} aria-label={`Lançamentos de ${p.socio.nome}`} className="flex w-full flex-col gap-3 py-3 text-left first:pt-0 active:opacity-60">
                  <span className="flex items-center gap-3">
                    <Avatar socio={p.socio} socios={socios} tamanho={32} />
                    <span className="min-w-0 flex-1 truncate font-medium">{p.socio.nome}</span>
                    <span className="shrink-0 text-sm text-texto-suave">{p.quantidade === 0 ? 'Nada em ' + nomeDoMes : p.quantidade === 1 ? '1 lançamento' : `${p.quantidade} lançamentos`}</span>
                    <ChevronRight size={18} strokeWidth={1.75} className="-mr-1 shrink-0 text-texto-fraco" />
                  </span>
                  <span className="numeros grid grid-cols-3 gap-3 text-[13px] whitespace-nowrap">
                    <span className="flex flex-col"><span className="text-[13px] text-texto-suave">Entradas</span><span className="text-entrada">{reais(p.entradas)}</span></span>
                    <span className="flex flex-col"><span className="text-[13px] text-texto-suave">Saídas</span><span className="text-saida">{reais(p.saidas)}</span></span>
                    <span className="flex flex-col"><span className="text-[13px] text-texto-suave">Retirou</span><span className="text-saida">{reais(p.retiradas)}</span></span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {retiradas > 0 && retiradas > doMes.atual.lucro ? (
            <p className="mt-1 flex items-start gap-2 text-[15px] font-medium text-atrasado">
              <TriangleAlert size={18} strokeWidth={1.9} className="mt-0.5 shrink-0" />
              <span>As retiradas de {nomeDoMes} (<span className="numeros">{reais(retiradas)}</span>) passaram do lucro do mês (<span className="numeros">{reaisComSinal(doMes.atual.lucro)}</span>).</span>
            </p>
          ) : null}
        </Cartao>
      </Grupo>
    </TelaDetalhe>
  )
}

export function Proximos() {
  const { lancamentos, socios, empresa, contasFixas, registros } = useLoja()
  const navegar = useNavigate()
  const hoje = hojeISO()
  const [aberto, setAberto] = useState<Lancamento | null>(null)
  const [pagando, setPagando] = useState<Ocorrencia | null>(null)
  const em30 = projetar(lancamentos, contasFixas, registros, empresa?.saldoInicial ?? null, hoje, 30)
  return (
    <TelaDetalhe titulo="Próximos 30 dias">
      <Cartao className="flex flex-col gap-3">
        <Linha rotulo="A receber" valor={reais(em30.entra)} cor="text-entrada" />
        <Linha rotulo="A pagar" valor={reais(em30.sai)} cor="text-saida" />
        <div className="flex items-baseline justify-between gap-3 border-t border-borda/70 pt-3">
          <span className="font-medium">Caixa em {diaMes(em30.ate)}</span>
          <span className={`numeros text-[20px] font-semibold ${em30.saldoFinal < 0 ? 'text-saida' : ''}`}>{em30.saldoFinal < 0 ? '−' : ''}{reais(Math.abs(em30.saldoFinal))}</span>
        </div>
      </Cartao>
      {em30.itens.length === 0 ? (
        <Vazio
          titulo="Nada a receber ou a pagar"
          explicacao="Lance com data futura o que já está combinado, como o resto de um projeto."
          acao={<Botao variante="secundario" onClick={() => navegar('/?data=futura')}>Lançar com data futura</Botao>}
        />
      ) : (
        // As linhas já têm 10px em cima e embaixo: o respiro no fim continua nos 32px de sempre.
        <ul className="-mt-3 -mb-2.5">
          {em30.itens.map((i) => (
            <li key={i.chave}>
              {i.lancamento ? (
                <LinhaLancamento l={i.lancamento} socios={socios} hoje={hoje} abrir={setAberto} mostrarData />
              ) : (
                <LinhaOcorrencia o={i.ocorrencia!} socios={socios} hoje={hoje} abrir={setPagando} />
              )}
            </li>
          ))}
        </ul>
      )}
      <EditarLancamento lancamento={aberto} fechar={() => setAberto(null)} />
      <FolhaPagarFixa ocorrencia={pagando} fechar={() => setPagando(null)} />
    </TelaDetalhe>
  )
}

export function ContasFixasTela() {
  const [nova, setNova] = useState(false)
  return (
    <TelaDetalhe titulo="Contas fixas" acao={{ rotulo: 'Adicionar', fazer: () => setNova(true) }}>
      <CartaoContasFixas nova={nova} fecharNova={() => setNova(false)} />
    </TelaDetalhe>
  )
}

export function Funcionarios() {
  const [nova, setNova] = useState(false)
  return (
    <TelaDetalhe titulo="Funcionários" acao={{ rotulo: 'Adicionar', fazer: () => setNova(true) }}>
      <CartaoContasFixas funcionarios nova={nova} fecharNova={() => setNova(false)} />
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
