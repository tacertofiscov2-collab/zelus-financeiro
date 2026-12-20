import { useEffect, useRef, useState } from 'react'
import { Teclado } from './Teclado'
import { centavosDe, deCentavos, exibirNumero, teclar, type Tecla } from '../dados/teclado'

type Props = { inicial?: number; aoMudar: (centavos: number) => void; cor?: 'entrada' | 'saida'; substituir?: boolean }

// Só valor + teclado (caixa de hoje, saldo inicial, meta, contas fixas, funcionários).
// Com "substituir", o primeiro número digitado troca o valor que veio preenchido.
export function EntradaValor({ inicial, aoMudar, cor, substituir = false }: Props) {
  const [valor, setValor] = useState(inicial ? deCentavos(inicial) : '')
  const trocar = useRef(substituir && Boolean(inicial))
  const aoTeclar = (t: Tecla) => {
    const recomeca = trocar.current && (/^\d+$/.test(t) || t === ',')
    trocar.current = false
    setValor((v) => teclar(recomeca ? '' : v, t))
  }
  const total = centavosDe(valor)
  const avisar = useRef(aoMudar)
  useEffect(() => { avisar.current = aoMudar })
  useEffect(() => { avisar.current(total) }, [total])
  const numero = exibirNumero(valor)
  const tamanho = numero.length <= 9 ? 'text-[min(60px,75cqh,15cqw)]' : 'text-[min(48px,75cqh,10cqw)]'
  return (
    <div className="flex min-h-[calc(var(--min-teclado)_+_44px)] flex-auto flex-col">
      <div className="flex min-h-11 max-h-[92px] flex-[1_2_92px] items-center justify-center [container-type:size]">
        <p aria-live="polite" className={`flex items-start gap-1.5 leading-none ${valor === '' ? '' : cor === 'entrada' ? 'text-entrada' : cor === 'saida' ? 'text-saida' : ''}`}>
          <span className="mt-[0.3em] text-[22px] font-medium text-texto-suave">R$</span>
          <span className={`font-titulo tracking-[-0.01em] ${tamanho} ${valor === '' ? 'opacity-35' : ''}`}>{numero}</span>
        </p>
      </div>
      <div className="min-h-[var(--min-teclado)] max-h-[300px] flex-[1_1_300px]">
        <Teclado aoTeclar={aoTeclar} />
      </div>
    </div>
  )
}
