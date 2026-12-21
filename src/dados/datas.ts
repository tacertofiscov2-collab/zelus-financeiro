// Datas como texto AAAA-MM-DD no dia local do aparelho (sem fuso para atrapalhar).

export function paraISO(d: Date): string {
  const a = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${a}-${m}-${dia}`
}

export function deISO(iso: string): Date {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(a, m - 1, d, 12)
}

export function hoje(): string {
  return paraISO(new Date())
}

export function somarDias(iso: string, dias: number): string {
  const d = deISO(iso)
  d.setDate(d.getDate() + dias)
  return paraISO(d)
}

export function mesDe(iso: string): string {
  return iso.slice(0, 7) // AAAA-MM
}

export function somarMeses(mes: string, n: number): string {
  const [a, m] = mes.split('-').map(Number)
  const d = new Date(a, m - 1 + n, 1, 12)
  return paraISO(d).slice(0, 7)
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

export function nomeMes(mes: string, comAno = true): string {
  const [a, m] = mes.split('-').map(Number)
  const nome = MESES[m - 1]
  const titulo = nome.charAt(0).toUpperCase() + nome.slice(1)
  return comAno ? `${titulo} de ${a}` : titulo
}

export function dataCurta(iso: string): string {
  const d = deISO(iso)
  const base = `${d.getDate()} ${MESES_CURTOS[d.getMonth()]}`
  return d.getFullYear() === new Date().getFullYear() ? base : `${base} ${d.getFullYear()}`
}

// "Hoje", "Ontem", "Amanhã" ou "Sexta, 18 dez".
export function nomeDia(iso: string): string {
  const h = hoje()
  if (iso === h) return 'Hoje'
  if (iso === somarDias(h, -1)) return 'Ontem'
  if (iso === somarDias(h, 1)) return 'Amanhã'
  return `${SEMANA[deISO(iso).getDay()]}, ${dataCurta(iso)}`
}

export function diasEntre(de: string, ate: string): number {
  return Math.round((deISO(ate).getTime() - deISO(de).getTime()) / 86_400_000)
}

// Último dia do mês (28, 29, 30 ou 31).
export function ultimoDia(mes: string): number {
  const [a, m] = mes.split('-').map(Number)
  return new Date(a, m, 0, 12).getDate()
}

// Dia do mês como data; 29, 30 ou 31 em mês mais curto cai no último dia.
export function diaNoMes(mes: string, dia: number): string {
  return `${mes}-${String(Math.min(Math.max(1, dia), ultimoDia(mes))).padStart(2, '0')}`
}

// Meses de "de" até "ate", inclusive (AAAA-MM).
export function mesesEntre(de: string, ate: string): string[] {
  const lista: string[] = []
  for (let m = de; m <= ate; m = somarMeses(m, 1)) lista.push(m)
  return lista
}

// Mesmo dia no mês anterior (31/03 → 28 ou 29/02), para comparar o mesmo período.
export function mesmoDiaMesAnterior(iso: string): string {
  return diaNoMes(somarMeses(mesDe(iso), -1), Number(iso.slice(8, 10)))
}

// "20/01".
export function diaMes(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`
}

const MESES_ABREV = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
export function mesCurto(mes: string): string {
  return MESES_ABREV[Number(mes.slice(5, 7)) - 1]
}
