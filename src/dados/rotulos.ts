import { hoje } from './datas'
import type { Tipo } from './tipos'

// Texto do botão de lançar: muda com o tipo e com a data (futura = a receber / a pagar).
export function rotuloLancar(v: { tipo: Tipo; data: string }): string {
  if (v.data > hoje()) return v.tipo === 'entrada' ? 'Lançar a receber' : 'Lançar a pagar'
  return v.tipo === 'entrada' ? 'Lançar entrada' : 'Lançar saída'
}
