import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { Folha } from './Folha'
import { Botao } from './Botao'
import { EntradaValor } from './EntradaValor'
import { SeletorData } from './SeletorData'
import { useLoja } from '../estado/Loja'
import { dataCurta, hoje, somarDias } from '../dados/datas'

export function FolhaSaldo({ aberta, fechar }: { aberta: boolean; fechar: () => void }) {
  return (
    <Folha aberta={aberta} fechar={fechar} titulo="Saldo inicial">
      {aberta ? <ConteudoSaldo fechar={fechar} /> : null}
    </Folha>
  )
}

function ConteudoSaldo({ fechar }: { fechar: () => void }) {
  const { empresa, salvarEmpresa } = useLoja()
  const atual = empresa?.saldoInicial
  const [valor, setValor] = useState(atual?.valor ?? 0)
  const [data, setData] = useState(atual?.data ?? hoje())
  const [escolhendo, setEscolhendo] = useState(false)
  const h = hoje()
  const salvar = async (saldoInicial: typeof atual | null) => {
    if (!empresa) return
    if (await salvarEmpresa({ nome: empresa.nome, saldoInicial: saldoInicial ?? null })) fechar()
  }
  // Acima de 600px de altura o teclado encolhe para caber sem rolar; abaixo disso a folha rola de verdade.
  return (
    <div className="flex flex-col [@media(min-height:601px)]:min-h-0 [@media(min-height:601px)]:flex-1">
      <p className="pt-1 text-[15px] text-texto-suave">Quanto a empresa tinha no começo do dia escolhido. O caixa conta a partir dele.</p>
      <button
        onClick={() => setEscolhendo(true)}
        className="mt-4 inline-flex min-h-10 items-center gap-1.5 self-start rounded-full border border-borda px-3.5 text-[15px] active:bg-destaque-suave"
      >
        <CalendarDays size={17} strokeWidth={1.75} />
        {data === h ? 'Hoje' : data === somarDias(h, -1) ? 'Ontem' : dataCurta(data)}
      </button>
      <EntradaValor inicial={atual?.valor} aoMudar={setValor} />
      <div className="flex flex-col gap-1 pt-3">
        <Botao onClick={() => salvar({ valor, data: data > h ? h : data })}>Salvar</Botao>
        {atual ? <Botao variante="texto" className="self-center" onClick={() => salvar(null)}>Remover saldo inicial</Botao> : null}
      </div>
      <SeletorData aberta={escolhendo} fechar={() => setEscolhendo(false)} valor={data} mudar={(d) => setData(d > h ? h : d)} />
    </div>
  )
}
