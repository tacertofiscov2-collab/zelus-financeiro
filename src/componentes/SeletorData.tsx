import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Folha } from './Folha'
import { Chip } from './Basicos'
import { deISO, hoje, mesDe, nomeMes, paraISO, somarDias, somarMeses } from '../dados/datas'

type Props = { aberta: boolean; fechar: () => void; valor: string; mudar: (iso: string) => void }

const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

// Escolha da data: atalhos (hoje, ontem) e um calendário do mês. Datas futuras viram previstas.
export function SeletorData({ aberta, fechar, valor, mudar }: Props) {
  const h = hoje()
  const ontem = somarDias(h, -1)
  const escolher = (iso: string) => { mudar(iso); fechar() }
  return (
    <Folha aberta={aberta} fechar={fechar} titulo="Data">
      <div className="flex gap-2 pt-2 pb-4">
        <Chip ativo={valor === h} onClick={() => escolher(h)}>Hoje</Chip>
        <Chip ativo={valor === ontem} onClick={() => escolher(ontem)}>Ontem</Chip>
      </div>
      <Calendario key={aberta ? valor : 'x'} valor={valor} escolher={escolher} />
      <p className="pt-4 text-sm text-texto-suave">Datas futuras ficam como a receber ou a pagar.</p>
    </Folha>
  )
}

function Calendario({ valor, escolher }: { valor: string; escolher: (iso: string) => void }) {
  const [mes, setMes] = useState(mesDe(valor))
  const h = hoje()
  const primeiro = deISO(`${mes}-01`)
  const inicio = primeiro.getDay()
  const ultimoDia = new Date(primeiro.getFullYear(), primeiro.getMonth() + 1, 0).getDate()
  const celulas: (string | null)[] = [
    ...Array<null>(inicio).fill(null),
    ...Array.from({ length: ultimoDia }, (_, i) => paraISO(new Date(primeiro.getFullYear(), primeiro.getMonth(), i + 1, 12))),
  ]

  return (
    <div>
      <div className="flex items-center justify-between pb-2">
        <button onClick={() => setMes(somarMeses(mes, -1))} aria-label="Mês anterior" className="-ml-2 flex size-11 items-center justify-center rounded-full active:bg-destaque-suave">
          <ChevronLeft size={22} strokeWidth={1.75} />
        </button>
        <p className="font-medium">{nomeMes(mes)}</p>
        <button onClick={() => setMes(somarMeses(mes, 1))} aria-label="Próximo mês" className="-mr-2 flex size-11 items-center justify-center rounded-full active:bg-destaque-suave">
          <ChevronRight size={22} strokeWidth={1.75} />
        </button>
      </div>
      <div className="grid grid-cols-7 text-center text-xs font-medium text-texto-fraco">
        {SEMANA.map((d, i) => <span key={i} className="pb-1">{d}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {celulas.map((iso, i) => {
          if (!iso) return <span key={`v${i}`} />
          const sel = iso === valor
          const ehHoje = iso === h
          return (
            <button
              key={iso}
              onClick={() => escolher(iso)}
              aria-label={deISO(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}
              aria-pressed={sel}
              className={`mx-auto flex size-11 items-center justify-center rounded-full text-[15px] numeros transition-colors ${
                sel ? 'bg-destaque text-destaque-texto' : ehHoje ? 'font-semibold text-texto ring-1 ring-borda-forte' : iso > h ? 'text-texto-suave active:bg-destaque-suave' : 'text-texto active:bg-destaque-suave'
              }`}
            >
              {Number(iso.slice(8))}
            </button>
          )
        })}
      </div>
    </div>
  )
}
