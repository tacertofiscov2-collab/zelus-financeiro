import type { DataISO } from './tipos'

const fmtISO = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' })

/** Data de hoje em São Paulo, 'AAAA-MM-DD'. */
export function hoje(agora: Date = new Date()): DataISO {
  return fmtISO.format(agora)
}

function partes(d: DataISO): [number, number, number] {
  const [a, m, dia] = d.split('-').map(Number)
  return [a, m, dia]
}

function paraUTC(d: DataISO): number {
  const [a, m, dia] = partes(d)
  return Date.UTC(a, m - 1, dia)
}

function deUTC(ms: number): DataISO {
  return new Date(ms).toISOString().slice(0, 10)
}

export function somarDias(d: DataISO, dias: number): DataISO {
  return deUTC(paraUTC(d) + dias * 86_400_000)
}

/** Dias de a até b (b − a). */
export function diasEntre(a: DataISO, b: DataISO): number {
  return Math.round((paraUTC(b) - paraUTC(a)) / 86_400_000)
}

function ultimoDia(ano: number, mes: number): number {
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate()
}

/** Soma meses mantendo o dia; se o mês não tiver o dia, usa o último dia do mês. */
export function somarMeses(d: DataISO, meses: number, diaBase?: number): DataISO {
  const [a, m, dia] = partes(d)
  const total = a * 12 + (m - 1) + meses
  const ano = Math.floor(total / 12)
  const mes = (total % 12) + 1
  const alvo = Math.min(diaBase ?? dia, ultimoDia(ano, mes))
  return `${ano}-${String(mes).padStart(2, '0')}-${String(alvo).padStart(2, '0')}`
}

export function inicioDoMes(d: DataISO): DataISO {
  return d.slice(0, 8) + '01'
}

export function fimDoMes(d: DataISO): DataISO {
  const [a, m] = partes(d)
  return `${d.slice(0, 8)}${String(ultimoDia(a, m)).padStart(2, '0')}`
}

export function fimDoAno(d: DataISO): DataISO {
  return `${d.slice(0, 4)}-12-31`
}

/** Meses do mês de `de` até o mês de `ate`, contando os dois (mínimo 1). */
export function mesesAte(de: DataISO, ate: DataISO): number {
  const [a1, m1] = partes(de)
  const [a2, m2] = partes(ate)
  return Math.max(1, a2 * 12 + m2 - (a1 * 12 + m1) + 1)
}

export function dentro(d: DataISO | null, inicio: DataISO, fim: DataISO): boolean {
  return d !== null && d >= inicio && d <= fim
}
