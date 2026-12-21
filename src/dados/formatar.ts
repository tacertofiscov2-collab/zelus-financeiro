// Formatação no padrão brasileiro. Use sempre estas funções em vez de formatar na mão.

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const numero = new Intl.NumberFormat('pt-BR')
const data = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/Sao_Paulo' })

export function formatarMoeda(valor: number): string {
  return moeda.format(valor)
}

// Recebe centavos. "R$ 1.480,00", com espaço que não quebra (o "R$" nunca fica sozinho no fim da linha).
export function reais(centavos: number): string {
  return moeda.format(centavos / 100).replace(/\s/g, '\u00a0')
}

// Com sinal: "+R$ 1.480,00" ou "−R$ 480,00".
export function reaisComSinal(centavos: number): string {
  if (centavos === 0) return reais(0)
  return `${centavos > 0 ? '+' : '−'}${reais(Math.abs(centavos))}`
}

export function formatarNumero(valor: number): string {
  return numero.format(valor)
}

export function formatarData(valor: Date | string): string {
  const d = typeof valor === 'string' ? new Date(valor) : valor
  if (Number.isNaN(d.getTime())) return ''
  return data.format(d)
}

export function hora(iso: string): string {
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function inicial(nome: string): string {
  return (nome.trim().charAt(0) || '?').toUpperCase()
}

export function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? ''
}

// Porcentagem a partir de uma fração (0,183 → "18%"). Abaixo de 10%, uma casa ("7,5%").
export function porcentagem(fracao: number): string {
  const valor = fracao * 100
  const umaCasa = Math.round(valor * 10) / 10
  if (Math.abs(umaCasa) < 10) return `${String(umaCasa).replace('.', ',')}%`
  return `${Math.round(valor)}%`
}

// Valor curto para cartões estreitos: sem centavos a partir de R$ 1.000 ("R$ 12.346").
export function reaisCurto(centavos: number): string {
  if (Math.abs(centavos) < 100_000) return reais(centavos)
  return reais(Math.round(centavos / 100) * 100).replace(/,00$/, '')
}

// Valor com o sinal da saída ou da entrada: "+R$ 10,00" (entrada) ou "−R$ 10,00" (saída).
export function reaisDoTipo(centavos: number, tipo: 'entrada' | 'saida'): string {
  return `${tipo === 'entrada' ? '+' : '−'}${reais(centavos)}`
}

// Cor do valor com sinal: positivo verde, negativo vermelho, zero neutro.
export function corDoValor(v: number): string {
  return v > 0 ? 'text-entrada' : v < 0 ? 'text-saida' : ''
}

// "1 mês", "1,7 meses", "4 meses" (para baixo, para não prometer o que o caixa não paga).
export function textoMeses(n: number): string {
  const arredondado = Math.floor(n * 10) / 10
  return `${String(arredondado).replace('.', ',')} ${arredondado === 1 ? 'mês' : 'meses'}`
}
