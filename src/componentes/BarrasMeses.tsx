import { useState } from 'react'
import { mesCurto, nomeMes } from '../dados/datas'
import { reais } from '../dados/formatar'
import type { Mes } from '../dados/contas'

// Entradas × saídas por mês (barras simples). O mês atual vai até hoje e fica marcado.
// Tocar num mês mostra os valores dele embaixo.
export function BarrasMeses({ meses }: { meses: Mes[] }) {
  const [escolhido, setEscolhido] = useState(meses.length - 1)
  const maior = Math.max(1, ...meses.flatMap((m) => [m.entradas, m.saidas]))
  const altura = (v: number) => (v > 0 ? `max(4px, ${(v / maior) * 100}%)` : '0px')
  const m = meses[Math.min(escolhido, meses.length - 1)]
  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-4 text-[13px] text-texto-suave" aria-hidden>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px] bg-entrada" />Entradas</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px] bg-saida" />Saídas</span>
      </div>
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${meses.length}, minmax(0, 1fr))` }} role="radiogroup" aria-label="Mês">
        {meses.map((x, i) => (
          <button
            key={x.mes}
            role="radio"
            aria-checked={i === escolhido}
            aria-label={`${nomeMes(x.mes)}${x.parcial ? ' até hoje' : ''}: entradas ${reais(x.entradas)}, saídas ${reais(x.saidas)}`}
            onClick={() => setEscolhido(i)}
            className={`flex flex-col items-center gap-1.5 rounded-md pt-2 pb-1 ${i === escolhido ? 'bg-destaque-suave' : ''}`}
          >
            <span className={`flex h-[104px] items-end gap-[2px] ${x.parcial ? 'opacity-60' : ''}`}>
              <span className="w-2.5 rounded-t-[4px] bg-entrada" style={{ height: altura(x.entradas) }} />
              <span className="w-2.5 rounded-t-[4px] bg-saida" style={{ height: altura(x.saidas) }} />
            </span>
            <span className={`text-[12px] leading-tight ${i === escolhido ? 'font-semibold text-texto' : 'text-texto-suave'}`}>{mesCurto(x.mes)}</span>
            <span className="h-3.5 text-[11px] leading-tight text-texto-suave">{x.parcial ? 'até hoje' : ''}</span>
          </button>
        ))}
      </div>
      <p className="text-[15px] text-texto-suave">
        {nomeMes(m.mes, false)}{m.parcial ? ' até hoje' : ''}: entrou <span className="numeros text-entrada">{reais(m.entradas)}</span> e saiu <span className="numeros text-saida">{reais(m.saidas)}</span>.
      </p>
    </div>
  )
}
