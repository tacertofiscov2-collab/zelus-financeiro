import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { Folha } from './Folha'
import { Botao } from './Botao'
import { EntradaValor } from './EntradaValor'
import { useAviso } from './Avisos'
import { useLoja } from '../estado/Loja'
import { fimDoMes } from '../dados/contas'
import { dataCurta, hoje as hojeISO, mesDe, nomeMes, somarMeses } from '../dados/datas'

type Props = { aberta: boolean; fechar: () => void; sugestao: number | null; nova?: boolean }

// Meta de entradas com prazo: valor e até quando (o fim de um mês). Uma por vez; fica na empresa (os dois veem).
// Trocar a meta que está valendo mantém o dia em que ela começou; meta nova (ou depois do prazo) começa hoje.
export function FolhaMeta({ aberta, fechar, sugestao, nova = false }: Props) {
  const { empresa } = useLoja()
  const editando = !nova && Boolean(empresa?.meta) && empresa!.meta!.fim >= hojeISO()
  const [escolhendoPrazo, setEscolhendoPrazo] = useState(false)
  const sair = () => { setEscolhendoPrazo(false); fechar() }
  return (
    <Folha aberta={aberta} fechar={sair} titulo={escolhendoPrazo ? 'Até quando' : editando ? 'Trocar a meta' : 'Definir uma meta'}>
      {aberta ? <Conteudo fechar={sair} sugestao={sugestao} editando={editando} escolhendoPrazo={escolhendoPrazo} setEscolhendoPrazo={setEscolhendoPrazo} /> : null}
    </Folha>
  )
}

type ConteudoProps = { fechar: () => void; sugestao: number | null; editando: boolean; escolhendoPrazo: boolean; setEscolhendoPrazo: (v: boolean) => void }

function Conteudo({ fechar, sugestao, editando, escolhendoPrazo, setEscolhendoPrazo }: ConteudoProps) {
  const { empresa, salvarMeta } = useLoja()
  const aviso = useAviso()
  const h = hojeISO()
  const atual = editando ? empresa!.meta! : null
  const inicial = atual?.valor ?? sugestao ?? 0
  const [valor, setValor] = useState(inicial)
  const [mesFim, setMesFim] = useState(atual ? mesDe(atual.fim) : mesDe(h))
  const [enviando, setEnviando] = useState(false)
  const inicio = atual?.inicio ?? h
  const meses = Array.from({ length: 12 }, (_, i) => somarMeses(mesDe(h), i))

  const salvar = async () => {
    if (valor <= 0) return
    setEnviando(true)
    const ok = await salvarMeta({ valor, inicio, fim: fimDoMes(mesFim) })
    setEnviando(false)
    if (!ok) return
    fechar()
    aviso('Meta salva')
  }
  const tirar = async () => {
    if (!(await salvarMeta(null))) return
    fechar()
    aviso('Meta tirada')
  }

  if (escolhendoPrazo) {
    return (
      <div className="flex flex-col gap-3 pt-1 pb-1">
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Até quando">
          {meses.map((m) => {
            const ativo = m === mesFim
            return (
              <button
                key={m}
                role="radio"
                aria-checked={ativo}
                onClick={() => { setMesFim(m); setEscolhendoPrazo(false) }}
                className={`flex min-h-14 flex-col items-center justify-center rounded-md text-[15px] leading-tight ${ativo ? 'bg-destaque font-semibold text-destaque-texto' : 'bg-destaque-suave active:bg-bege'}`}
              >
                <span>{nomeMes(m, false)}</span>
                {m.slice(0, 4) !== h.slice(0, 4) ? <span className={`text-[13px] ${ativo ? '' : 'text-texto-suave'}`}>{m.slice(0, 4)}</span> : null}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-auto flex-col">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1">
        <span className="text-[15px] text-texto-suave">Vendas de {inicio === h ? 'hoje' : dataCurta(inicio)} até</span>
        <button
          onClick={() => setEscolhendoPrazo(true)}
          aria-label={`Prazo: ${nomeMes(mesFim)}`}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-borda px-3.5 text-[15px] active:bg-destaque-suave"
        >
          <CalendarDays size={17} strokeWidth={1.75} />
          {mesFim === mesDe(h) ? `${nomeMes(mesFim, false)} (este mês)` : nomeMes(mesFim)}
        </button>
      </div>
      {!atual && sugestao ? <p className="pt-2 text-[15px] text-texto-suave">Já vem com o valor para pagar as contas do mês.</p> : null}
      <EntradaValor inicial={inicial || undefined} aoMudar={setValor} cor="entrada" substituir />
      <div className="flex flex-col gap-1 pt-3">
        <Botao disabled={valor <= 0} carregando={enviando} onClick={() => void salvar()}>Salvar</Botao>
        {empresa?.meta ? <Botao variante="texto" className="self-center" onClick={() => void tirar()}>Tirar a meta</Botao> : null}
      </div>
    </div>
  )
}
