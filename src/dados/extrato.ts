import type { Lancamento, Tipo } from './tipos'
import { semAcento, sugerirCategoria } from './categorias'

// Leitor de extrato bancário: texto colado do app/site do banco, OFX ou CSV.
// Não precisa acertar 100%: a pessoa revisa tudo antes de importar.

export type ItemExtrato = {
  chave: string
  data: string
  descricao: string
  valor: number // centavos, positivo
  tipo: Tipo
  categoria: string | null
  repetido: boolean
}

type Bruto = { data: string; descricao: string; centavos: number; sinalCerto: boolean }

const MESES: Record<string, number> = { jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6, jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12 }
const PALAVRAS_ENTRADA = ['recebid', 'credito', 'deposito', 'estorno', 'rendimento', 'reembolso', 'devolucao']
const PALAVRAS_SAIDA = ['enviad', 'pagamento', 'pagto', 'compra', 'debito', 'saque', 'tarifa', 'boleto', 'pago ']
const IGNORAR = ['saldo', 'total de', 'limite']

export function lerExtrato(texto: string, hoje: string): Omit<ItemExtrato, 'repetido' | 'chave'>[] {
  const limpo = texto.replace(/\r/g, '').trim()
  if (!limpo) return []
  let brutos: Bruto[]
  if (/<stmttrn>/i.test(limpo)) brutos = lerOfx(limpo)
  else if (pareceCsv(limpo)) brutos = lerCsv(limpo, hoje)
  else brutos = lerTexto(limpo, hoje)

  return brutos
    .filter((b) => b.centavos !== 0 && b.data)
    .map((b) => {
      const tipo: Tipo = b.sinalCerto ? (b.centavos > 0 ? 'entrada' : 'saida') : adivinharTipo(b.descricao)
      const descricao = arrumarDescricao(b.descricao)
      return { data: b.data, descricao, valor: Math.abs(b.centavos), tipo, categoria: sugerirCategoria(descricao, tipo) }
    })
    .sort((a, b) => b.data.localeCompare(a.data))
}

// Marca como repetido o que já existe no app (mesmo tipo, valor e dia). Cada lançamento existente casa com um item só.
export function marcarRepetidos(itens: Omit<ItemExtrato, 'repetido' | 'chave'>[], existentes: Lancamento[]): ItemExtrato[] {
  const usados = new Set<string>()
  return itens.map((item, i) => {
    const igual = existentes.find((l) => !usados.has(l.id) && l.tipo === item.tipo && l.valor === item.valor && l.data === item.data)
    if (igual) usados.add(igual.id)
    return { ...item, chave: `${i}-${item.data}-${item.valor}`, repetido: Boolean(igual) }
  })
}

function adivinharTipo(descricao: string): Tipo {
  const t = semAcento(descricao.toLowerCase())
  if (PALAVRAS_ENTRADA.some((p) => t.includes(p))) return 'entrada'
  if (PALAVRAS_SAIDA.some((p) => t.includes(p))) return 'saida'
  return 'saida'
}

function arrumarDescricao(texto: string): string {
  let t = texto.replace(/\s+/g, ' ').replace(/^[\s\-–—|·:;,]+|[\s\-–—|·:;,]+$/g, '').trim()
  if (!t) return ''
  if (t === t.toUpperCase() && /[A-Z]/.test(t)) {
    const pequenas = ['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'para']
    t = t.toLowerCase().split(' ').map((p, i) => (i > 0 && pequenas.includes(p) ? p : p.charAt(0).toUpperCase() + p.slice(1))).join(' ')
  }
  return t.slice(0, 80)
}

// ---------- datas ----------

function montarData(dia: number, mes: number, ano: number | null, hoje: string): string {
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return ''
  const [ah] = hoje.split('-').map(Number)
  let a = ano ?? ah
  if (a < 100) a += 2000
  const iso = `${a}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
  // Sem ano e a data caiu no futuro: é do ano passado (extrato de dezembro colado em janeiro).
  if (ano === null && iso > hoje) return `${a - 1}${iso.slice(4)}`
  return iso
}

const RE_DATA_NUM = /(?<!\d)(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?!\d)|(?<!\d)(\d{1,2})-(\d{1,2})-(\d{2,4})(?!\d)/
const RE_DATA_ISO = /(?<!\d)(\d{4})-(\d{2})-(\d{2})(?!\d)/
const RE_DATA_NOME = /(?<!\d)(\d{1,2})\s+(?:de\s+)?(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-zç]*\.?(?:\s+(?:de\s+)?(\d{4}))?/i

function acharData(linha: string, hoje: string): { data: string; trecho: string } | null {
  const iso = linha.match(RE_DATA_ISO)
  if (iso) return { data: montarData(+iso[3], +iso[2], +iso[1], hoje), trecho: iso[0] }
  const num = linha.match(RE_DATA_NUM)
  if (num) {
    const dia = +(num[1] ?? num[4]); const mes = +(num[2] ?? num[5]); const ano = num[3] ?? num[6]
    const data = montarData(dia, mes, ano ? +ano : null, hoje)
    if (data) return { data, trecho: num[0] }
  }
  const nome = semAcento(linha).match(RE_DATA_NOME)
  if (nome) {
    const data = montarData(+nome[1], MESES[nome[2].toLowerCase()], nome[3] ? +nome[3] : null, hoje)
    if (data) return { data, trecho: linha.slice(nome.index!, nome.index! + nome[0].length) }
  }
  const so = semAcento(linha.trim().toLowerCase())
  if (so === 'hoje') return { data: hoje, trecho: linha }
  if (so === 'ontem') {
    const d = new Date(`${hoje}T12:00:00`); d.setDate(d.getDate() - 1)
    return { data: d.toISOString().slice(0, 10), trecho: linha }
  }
  return null
}

// ---------- valores ----------

// Valor com centavos, como aparece em extrato: "-R$ 1.234,56", "R$ -480,00", "1.234,56 D", "+ 50,00".
const RE_VALOR = /(?:([+\-−])\s?R\$\s*|R\$\s*([+\-−])?\s*|([+\-−]))?((?:\d{1,3}(?:\.\d{3})+|\d+),\d{2})(?!\d)(?:\s?([CD])(?![A-Za-z]))?/g

function acharValor(linha: string): { centavos: number; sinalCerto: boolean; trechos: string[] } | null {
  const achados = [...linha.matchAll(RE_VALOR)]
  if (!achados.length) return null
  const m = achados[0]
  const sinal = m[1] ?? m[2] ?? m[3]
  const numero = Number(m[4].replace(/\./g, '').replace(',', '.'))
  const centavos = Math.round(numero * 100)
  let sinalCerto = false
  let negativo = false
  if (sinal) { sinalCerto = true; negativo = sinal !== '+' }
  else if (m[5]) { sinalCerto = true; negativo = m[5] === 'D' }
  return { centavos: negativo ? -centavos : centavos, sinalCerto, trechos: achados.map((a) => a[0]) }
}

// ---------- texto colado ----------

function lerTexto(texto: string, hoje: string): Bruto[] {
  const saida: Bruto[] = []
  let dataAtual = ''
  let pendente: string[] = []
  for (const original of texto.split('\n')) {
    const linha = original.trim()
    if (!linha) continue
    const minuscula = semAcento(linha.toLowerCase())
    if (IGNORAR.some((p) => minuscula.includes(p))) { pendente = []; continue }

    const data = acharData(linha, hoje)
    let resto = linha
    if (data) { dataAtual = data.data; resto = resto.replace(data.trecho, ' ') }
    const valor = acharValor(resto)
    if (!valor) {
      // Linha com data e sem valor abre um novo grupo; o texto dela pode ser o começo da descrição.
      if (data) pendente = resto.trim() ? [resto.trim()] : []
      else pendente.push(resto.trim())
      continue
    }
    for (const t of valor.trechos) resto = resto.replace(t, ' ')
    resto = resto.replace(/R\$/g, ' ')
    // Linha com data e valor é completa; as linhas soltas antes dela não fazem parte.
    const descricao = data ? resto : [...pendente, resto].join(' ')
    pendente = []
    if (!dataAtual) continue
    saida.push({ data: dataAtual, descricao, centavos: valor.centavos, sinalCerto: valor.sinalCerto })
  }
  return saida
}

// ---------- OFX ----------

function lerOfx(texto: string): Bruto[] {
  const blocos = texto.split(/<stmttrn>/i).slice(1)
  return blocos.map((b) => {
    const campo = (nome: string) => b.match(new RegExp(`<${nome}>([^<\\r\\n]*)`, 'i'))?.[1]?.trim() ?? ''
    const quando = campo('DTPOSTED')
    const data = quando.length >= 8 ? `${quando.slice(0, 4)}-${quando.slice(4, 6)}-${quando.slice(6, 8)}` : ''
    const valor = Number(campo('TRNAMT').replace(',', '.'))
    const descricao = campo('MEMO') || campo('NAME')
    return { data, descricao, centavos: Math.round(valor * 100), sinalCerto: true }
  })
}

// ---------- CSV ----------

function pareceCsv(texto: string): boolean {
  const primeira = semAcento(texto.split('\n')[0].toLowerCase())
  return /[;,\t]/.test(primeira) && primeira.includes('data') && (primeira.includes('valor') || primeira.includes('credito') || primeira.includes('debito'))
}

function separarCsv(linha: string, sep: string): string[] {
  const campos: string[] = []
  let atual = ''
  let aspas = false
  for (const c of linha) {
    if (c === '"') aspas = !aspas
    else if (c === sep && !aspas) { campos.push(atual.trim()); atual = '' }
    else atual += c
  }
  campos.push(atual.trim())
  return campos
}

function numeroFlexivel(texto: string): number {
  let t = texto.replace(/R\$|\s/g, '').replace('−', '-')
  if (!t) return 0
  const ultimaVirgula = t.lastIndexOf(','); const ultimoPonto = t.lastIndexOf('.')
  if (ultimaVirgula > ultimoPonto) t = t.replace(/\./g, '').replace(',', '.')
  else if (ultimoPonto > ultimaVirgula && ultimaVirgula >= 0) t = t.replace(/,/g, '')
  else if (ultimoPonto >= 0 && !/\.\d{1,2}$/.test(t)) t = t.replace(/\./g, '')
  const n = Number(t)
  return Number.isFinite(n) ? Math.round(n * 100) : 0
}

function lerCsv(texto: string, hoje: string): Bruto[] {
  const linhas = texto.split('\n').filter((l) => l.trim())
  const cabecalho = linhas[0]
  const sep = [';', '\t', ','].map((s) => ({ s, n: cabecalho.split(s).length })).sort((a, b) => b.n - a.n)[0].s
  const nomes = separarCsv(cabecalho, sep).map((n) => semAcento(n.toLowerCase()))
  const col = (testa: (n: string) => boolean) => nomes.findIndex(testa)
  const iData = col((n) => n.includes('data'))
  const iValor = col((n) => n.includes('valor') && !n.includes('saldo'))
  const iCredito = col((n) => n.includes('credito'))
  const iDebito = col((n) => n.includes('debito'))
  const iDescricoes = nomes
    .map((n, i) => (/descri|histor|lancamento|estabelecimento|detalhe|titulo|memo/.test(n) && !n.includes('data') ? i : -1))
    .filter((i) => i >= 0)

  return linhas.slice(1).map((linha) => {
    const campos = separarCsv(linha, sep)
    const data = acharData(campos[iData] ?? '', hoje)?.data ?? ''
    let centavos = 0
    if (iValor >= 0) centavos = numeroFlexivel(campos[iValor] ?? '')
    else centavos = Math.abs(numeroFlexivel(campos[iCredito] ?? '')) - Math.abs(numeroFlexivel(campos[iDebito] ?? ''))
    const descricao = iDescricoes.map((i) => campos[i] ?? '').filter(Boolean).join(' · ')
    return { data, descricao, centavos, sinalCerto: true }
  })
}
