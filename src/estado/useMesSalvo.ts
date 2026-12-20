import { useState } from 'react'
import { hoje, mesDe, somarMeses } from '../dados/datas'

// Mês escolhido no Histórico e nos Lançamentos do mês da Empresa. Fica só na memória: as duas telas
// andam juntas, e ao abrir o app volta para o mês atual. Avança só até o último mês que tem lançamento.
let escolhido: string | null = null

export function escolherMes(mes: string) {
  escolhido = mes
}

export function useMesSalvo(ultimoComLancamento: string): [string, (delta: number) => void, boolean] {
  const atual = mesDe(hoje())
  const limite = ultimoComLancamento > atual ? ultimoComLancamento : atual
  const [mes, setMes] = useState(() => (escolhido && escolhido <= limite ? escolhido : atual))
  const visivel = mes > limite ? limite : mes
  const mudar = (delta: number) => {
    const novo = somarMeses(visivel, delta)
    if (novo > limite) return
    escolhido = novo
    setMes(novo)
  }
  return [visivel, mudar, visivel < limite]
}
