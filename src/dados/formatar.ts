// Formatação no padrão brasileiro. Use sempre estas funções em vez de formatar na mão.

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const numero = new Intl.NumberFormat('pt-BR')
const data = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/Sao_Paulo' })

export function formatarMoeda(valor: number): string {
  return moeda.format(valor)
}

export function formatarNumero(valor: number): string {
  return numero.format(valor)
}

export function formatarData(valor: Date | string): string {
  const d = typeof valor === 'string' ? new Date(valor) : valor
  if (Number.isNaN(d.getTime())) return ''
  return data.format(d)
}
