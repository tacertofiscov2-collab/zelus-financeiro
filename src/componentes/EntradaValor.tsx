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
  const tamanho = numero.length <= 9 ? 'text-[min(60px,8.4dvh)]' : 'text-[min(48px,7dvh)]'
  // Em tela baixa o valor e o teclado encolhem (teclado até 176px) para a folha caber sem rolar;
  // menos que isso não encolhem: a folha rola em vez de o botão ficar por cima do teclado.
  return (
    <div className="flex min-h-[calc(max(64px,min(92px,12.5dvh))_+_176px)] flex-1 flex-col">
      <div className="flex min-h-[max(64px,min(92px,12.5dvh))] flex-1 flex-col items-center justify-center">
        <p aria-live="polite" className={`flex items-start gap-1.5 leading-none ${valor === '' ? '' : cor === 'entrada' ? 'text-entrada' : cor === 'saida' ? 'text-saida' : ''}`}>
          <span className="mt-[0.3em] text-[22px] font-medium text-texto-suave">R$</span>
          <span className={`font-titulo tracking-[-0.01em] ${tamanho} ${valor === '' ? 'opacity-35' : ''}`}>{numero}</span>
        </p>
      </div>
      <div className="h-[clamp(196px,38dvh,300px)] min-h-[176px] shrink">
        <Teclado aoTeclar={aoTeclar} />
      </div>
    </div>
  )
}
