import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, UserPlus } from 'lucide-react'
import { Layout, Pagina, Titulo } from '../componentes/Layout'
import { CartaoLink, LinhaLista, Lista } from '../componentes/Basicos'
import { Folha } from '../componentes/Folha'
import { FolhaMeta } from '../componentes/FolhaMeta'
import { useAviso } from '../componentes/Avisos'
import { BotoesConvite } from '../componentes/BotoesConvite'
import { useLoja } from '../estado/Loja'
import {
  caixaHoje, custosFixosDoMes, folego, margemDeContribuicao, pontoDeEquilibrio, projetar, resultadoDoMes, situacaoMeta, sugerirMeta,
} from '../dados/contas'
import { diaMes, hoje as hojeISO, mesDe, nomeMes } from '../dados/datas'
import { corDoValor, reais, reaisComSinal, textoMeses } from '../dados/formatar'
import { linkDoConvite } from '../dados/convite'

// A empresa toda, em resumo: cada cartão mostra um número e abre a tela do assunto (com voltar).
// Todas as contas ficam em src/dados/contas.ts (com teste); aqui só mudam de lugar.
export function Empresa() {
  const { lancamentos, socios, empresa, contasFixas, registros } = useLoja()
  const navegar = useNavigate()
  const aviso = useAviso()
  const hoje = hojeISO()
  const mes = mesDe(hoje)
  const [definindoMeta, setDefinindoMeta] = useState(false)
  const [convidando, setConvidando] = useState(false)

  const saldoInicial = empresa?.saldoInicial ?? null
  const caixa = caixaHoje(lancamentos, saldoInicial, hoje)
  const fixos = custosFixosDoMes(contasFixas, mes)
  const meses = folego(caixa, fixos)
  const em60 = projetar(lancamentos, contasFixas, registros, saldoInicial, hoje, 60)
  const em30 = projetar(lancamentos, contasFixas, registros, saldoInicial, hoje, 30)
  const atrasados = em30.itens.filter((i) => i.atrasado).length
  const doMes = resultadoDoMes(lancamentos, hoje).atual
  const sugestao = sugerirMeta(pontoDeEquilibrio(fixos, margemDeContribuicao(lancamentos, hoje)))
  const meta = empresa?.meta ? situacaoMeta(lancamentos, empresa.meta, hoje) : null
  const negativo = em60.primeiroNegativo

  return (
    <Layout>
      <Titulo>{empresa?.nome ?? 'Empresa'}</Titulo>
      <Pagina>
        <button onClick={() => navegar('/empresa/caixa')} className="flex flex-col text-left active:opacity-70" aria-label={`Caixa hoje: ${caixa < 0 ? '−' : ''}${reais(Math.abs(caixa))}`}>
          <span className="flex items-center gap-1 text-sm text-texto-suave">
            Caixa hoje
            <ChevronRight size={16} strokeWidth={1.75} className="text-texto-fraco" />
          </span>
          <span className={`numeros mt-1 font-titulo text-[44px] leading-none ${caixa < 0 ? 'text-saida' : ''}`}>{caixa < 0 ? '−' : ''}{reais(Math.abs(caixa))}</span>
          {negativo ? (
            <span className="mt-3 text-[15px] font-semibold text-atrasado">
              {negativo.data === hoje ? 'Hoje' : `Em ${diaMes(negativo.data)}`} o caixa fica em <span className="numeros whitespace-nowrap">−{reais(Math.abs(negativo.saldo))}</span>
            </span>
          ) : meses !== null ? (
            <span className={`mt-3 text-[15px] ${meses < 1 ? 'font-medium text-atrasado' : 'text-texto-suave'}`}>
              {meses < 1 ? 'Dá para menos de 1 mês de contas fixas' : `Dá para ${textoMeses(meses)} de contas fixas`}
            </span>
          ) : null}
        </button>

        <div className="flex flex-col gap-titulo">
          {empresa?.meta && meta ? (
            <CartaoLink titulo={`Meta até ${nomeMes(mesDe(empresa.meta.fim), false).toLowerCase()}`} abrir={() => navegar('/empresa/meta')}>
              <BarraMeta entrou={meta.entrou} valor={meta.valor} parte={meta.parte} />
              <span className={`text-[15px] font-medium ${meta.batida ? 'text-entrada' : meta.vencida ? 'text-atrasado' : ''}`}>
                {meta.batida ? 'Meta batida' : meta.vencida ? 'O prazo acabou' : <>Faltam <span className="numeros">{reais(meta.falta)}</span></>}
              </span>
            </CartaoLink>
          ) : (
            <CartaoLink titulo="Meta" abrir={() => setDefinindoMeta(true)}>
              <span className="text-[17px] font-semibold">Definir uma meta</span>
            </CartaoLink>
          )}

          <CartaoLink titulo={`Lucro de ${nomeMes(mes, false).toLowerCase()}`} abrir={() => navegar('/empresa/mes')}>
            <span className={`numeros text-[26px] leading-tight font-semibold ${corDoValor(doMes.lucro)}`}>{reaisComSinal(doMes.lucro)}</span>
            <span className="grid grid-cols-2 gap-3">
              <Numero rotulo="Entradas" valor={reais(doMes.entradas)} cor="text-entrada" />
              <Numero rotulo="Saídas" valor={reais(doMes.saidas)} cor="text-saida" />
            </span>
          </CartaoLink>

          <CartaoLink titulo="Próximos 30 dias" abrir={() => navegar('/empresa/proximos')}>
            <span className="grid grid-cols-2 gap-3">
              <Numero rotulo="A receber" valor={reais(em30.entra)} cor="text-entrada" grande />
              <Numero rotulo="A pagar" valor={reais(em30.sai)} cor="text-saida" grande />
            </span>
            {atrasados > 0 ? <span className="text-[15px] font-medium text-atrasado">{atrasados === 1 ? '1 atrasado' : `${atrasados} atrasados`}</span> : null}
          </CartaoLink>
        </div>

        <Lista>
          <LinhaLista rotulo="Clientes" abrir={() => navegar('/empresa/clientes')} />
          <LinhaLista rotulo="Funcionários" abrir={() => navegar('/empresa/funcionarios')} />
          <LinhaLista rotulo="Contas fixas" abrir={() => navegar('/empresa/contas-fixas')} />
          <LinhaLista rotulo="Lançamentos do mês" abrir={() => navegar('/empresa/lancamentos')} />
          {socios.length < 2 ? (
            <LinhaLista
              rotulo="Convidar quem lança com você"
              icone={<span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-dashed border-borda-forte text-texto-suave"><UserPlus size={16} strokeWidth={1.75} /></span>}
              abrir={() => setConvidando(true)}
            />
          ) : null}
        </Lista>
      </Pagina>
      <FolhaMeta aberta={definindoMeta} fechar={() => setDefinindoMeta(false)} sugestao={sugestao} />
      <Folha aberta={convidando} fechar={() => setConvidando(false)} titulo="Convidar quem lança com você">
        {empresa ? (
          <>
            <p className="pt-1 text-texto-suave">Mande o link. Ele cria a conta dele e entra na {empresa.nome}.</p>
            <BotoesConvite link={linkDoConvite(empresa.codigoConvite)} codigo={empresa.codigoConvite} empresa={empresa.nome} aviso={aviso} />
          </>
        ) : null}
      </Folha>
    </Layout>
  )
}

function Numero({ rotulo, valor, cor, grande = false }: { rotulo: string; valor: string; cor: string; grande?: boolean }) {
  return (
    <span className="flex min-w-0 flex-col">
      <span className="text-[13px] text-texto-suave">{rotulo}</span>
      <span className={`numeros whitespace-nowrap ${grande ? 'text-[18px] font-semibold' : 'text-[15px] font-medium'} ${cor}`}>{valor}</span>
    </span>
  )
}

// Quanto já entrou de quanto, com a barra.
export function BarraMeta({ entrou, valor, parte }: { entrou: number; valor: number; parte: number }) {
  return (
    <span className="flex flex-col gap-2.5">
      <span className="flex flex-wrap items-baseline gap-x-2">
        <span className="numeros text-[22px] leading-tight font-semibold text-entrada">{reais(entrou)}</span>
        <span className="numeros text-[15px] text-texto-suave">de {reais(valor)}</span>
      </span>
      <span className="block h-2.5 overflow-hidden rounded-full bg-destaque-suave" aria-hidden>
        <span className="block h-full rounded-full bg-entrada" style={{ width: `${Math.max(parte > 0 ? 2 : 0, parte * 100)}%` }} />
      </span>
    </span>
  )
}
