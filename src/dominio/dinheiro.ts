// Regras de dinheiro do Zelus Financeiro. Fonte da verdade: as telas só chamam estas funções.
import { dentro, diasEntre, mesesAte, somarDias, somarMeses } from './datas'
import type { Base, Centavos, DataISO, Lancamento, Membro, Meta, Obra, Parcela } from './tipos'

const soma = (xs: Centavos[]) => xs.reduce((t, x) => t + x, 0)

/** Remove o que pertence a obras canceladas (saem de todos os totais). */
export function semCanceladas(base: Base): Base {
  const canceladas = new Set(base.obras.filter((o) => o.status === 'cancelada').map((o) => o.id))
  if (canceladas.size === 0) return base
  return {
    ...base,
    parcelas: base.parcelas.filter((p) => !canceladas.has(p.obra_id)),
    lancamentos: base.lancamentos.filter((l) => !l.obra_id || !canceladas.has(l.obra_id)),
  }
}

// ---------- Caixa ----------

/**
 * Caixa = saldo inicial + parcelas recebidas + entradas pagas + aportes
 *         − gastos pagos pela empresa − retiradas − reembolsos.
 * Gasto pago do bolso do sócio não sai do caixa.
 */
export function caixa(baseBruta: Base): Centavos {
  const base = semCanceladas(baseBruta)
  const recebido = soma(base.parcelas.filter((p) => p.recebida_em).map((p) => p.valor_centavos))
  let total = base.saldoInicial + recebido
  for (const l of base.lancamentos) {
    if (l.status !== 'pago') continue
    if (l.tipo === 'entrada' || l.tipo === 'aporte') total += l.valor_centavos
    else if (l.tipo === 'retirada' || l.tipo === 'reembolso') total -= l.valor_centavos
    else if (l.tipo === 'gasto' && l.pago_por === 'empresa') total -= l.valor_centavos
  }
  return total
}

// ---------- A receber / a pagar ----------

export function parcelaAtrasada(p: Parcela, hoje: DataISO): boolean {
  return !p.recebida_em && p.vencimento !== null && p.vencimento < hoje
}

export function contaAtrasada(l: Lancamento, hoje: DataISO): boolean {
  return l.status === 'a_pagar' && l.vencimento !== null && l.vencimento < hoje
}

export function parcelasEmAberto(base: Base): Parcela[] {
  return semCanceladas(base).parcelas.filter((p) => !p.recebida_em)
}

export function contasAPagar(base: Base): Lancamento[] {
  return semCanceladas(base).lancamentos.filter((l) => l.tipo === 'gasto' && l.status === 'a_pagar')
}

/** Caixa previsto daqui a `dias`: soma o que vence até lá (inclui atrasados). Sem vencimento fica de fora. */
export function previsao(base: Base, hoje: DataISO, dias = 30): Centavos {
  const limite = somarDias(hoje, dias)
  const entra = soma(parcelasEmAberto(base).filter((p) => p.vencimento !== null && p.vencimento <= limite).map((p) => p.valor_centavos))
  const sai = soma(contasAPagar(base).filter((l) => l.vencimento !== null && l.vencimento <= limite).map((l) => l.valor_centavos))
  return caixa(base) + entra - sai
}

export type GrupoVencimento = 'atrasadas' | 'semana' | 'mes' | 'depois' | 'sem_data'

export function grupoVencimento(venc: DataISO | null, hoje: DataISO): GrupoVencimento {
  if (venc === null) return 'sem_data'
  if (venc < hoje) return 'atrasadas'
  if (venc <= somarDias(hoje, 7)) return 'semana'
  if (venc <= somarDias(hoje, 30)) return 'mes'
  return 'depois'
}

// ---------- Período (regime de caixa) ----------

export type ResumoPeriodo = { entrou: Centavos; saiu: Centavos; sobrou: Centavos }

/** Entrou = parcelas recebidas + entradas; saiu = gastos pagos (empresa e sócio). Retirada/aporte/reembolso não contam. */
export function resumoPeriodo(baseBruta: Base, inicio: DataISO, fim: DataISO): ResumoPeriodo {
  const base = semCanceladas(baseBruta)
  const parcelas = soma(base.parcelas.filter((p) => dentro(p.recebida_em, inicio, fim)).map((p) => p.valor_centavos))
  const pagos = base.lancamentos.filter((l) => l.status === 'pago' && dentro(l.data, inicio, fim))
  const entradas = soma(pagos.filter((l) => l.tipo === 'entrada').map((l) => l.valor_centavos))
  const saiu = soma(pagos.filter((l) => l.tipo === 'gasto').map((l) => l.valor_centavos))
  const entrou = parcelas + entradas
  return { entrou, saiu, sobrou: entrou - saiu }
}

/** Gastos pagos no período por categoria (sem categoria = null), do maior para o menor. */
export function gastosPorCategoria(baseBruta: Base, inicio: DataISO, fim: DataISO): { categoria_id: string | null; total: Centavos }[] {
  const base = semCanceladas(baseBruta)
  const mapa = new Map<string | null, Centavos>()
  for (const l of base.lancamentos) {
    if (l.tipo !== 'gasto' || l.status !== 'pago' || !dentro(l.data, inicio, fim)) continue
    mapa.set(l.categoria_id, (mapa.get(l.categoria_id) ?? 0) + l.valor_centavos)
  }
  return [...mapa.entries()].map(([categoria_id, total]) => ({ categoria_id, total })).sort((a, b) => b.total - a.total)
}

// ---------- Obra ----------

export type ResumoObra = {
  recebido: Centavos
  gasto: Centavos
  gastoPago: Centavos
  bancando: Centavos
  faltaReceber: Centavos | null
  lucro: Centavos | null
  margem: number | null
  previstoMenosRealizado: Centavos | null
}

export function resumoObra(obra: Obra, base: Base): ResumoObra {
  const parcelas = base.parcelas.filter((p) => p.obra_id === obra.id)
  const lancs = base.lancamentos.filter((l) => l.obra_id === obra.id)
  const recebido =
    soma(parcelas.filter((p) => p.recebida_em).map((p) => p.valor_centavos)) +
    soma(lancs.filter((l) => l.tipo === 'entrada' && l.status === 'pago').map((l) => l.valor_centavos))
  const gastos = lancs.filter((l) => l.tipo === 'gasto')
  const gasto = soma(gastos.map((l) => l.valor_centavos))
  const gastoPago = soma(gastos.filter((l) => l.status === 'pago').map((l) => l.valor_centavos))
  const total = obra.valor_total_centavos
  const lucro = total === null ? null : total - gasto
  return {
    recebido,
    gasto,
    gastoPago,
    bancando: Math.max(0, gastoPago - recebido),
    faltaReceber: total === null ? null : Math.max(0, total - recebido),
    lucro,
    margem: total && lucro !== null ? lucro / total : null,
    previstoMenosRealizado: obra.custo_previsto_centavos === null ? null : obra.custo_previsto_centavos - gasto,
  }
}

// ---------- Sócios ----------

export type ResumoSocio = {
  membro: Membro
  retirou: Centavos
  aportou: Centavos
  pagouDoBolso: Centavos
  reembolsado: Centavos
  aReembolsar: Centavos
  retiradaJusta: Centavos | null
  diferenca: Centavos | null
}

/** Valores do período; "a reembolsar" é o acumulado até o fim do período. */
export function resumoSocios(membros: Membro[], baseBruta: Base, inicio: DataISO, fim: DataISO): ResumoSocio[] {
  const base = semCanceladas(baseBruta)
  const ls = base.lancamentos.filter((l) => l.status === 'pago')
  const noPeriodo = ls.filter((l) => dentro(l.data, inicio, fim))
  const ateFim = ls.filter((l) => l.data <= fim)
  const doMembro = (xs: Lancamento[], tipo: Lancamento['tipo'], id: string) =>
    soma(xs.filter((l) => l.tipo === tipo && l.membro_id === id).map((l) => l.valor_centavos))
  const bolso = (xs: Lancamento[], id: string) =>
    soma(xs.filter((l) => l.tipo === 'gasto' && l.pago_por === 'socio' && l.pago_por_membro_id === id).map((l) => l.valor_centavos))

  const totalRetiradas = soma(noPeriodo.filter((l) => l.tipo === 'retirada').map((l) => l.valor_centavos))
  const divisaoCompleta = membros.length > 0 && membros.every((m) => m.participacao_pct !== null)

  return membros.map((m) => {
    const retirou = doMembro(noPeriodo, 'retirada', m.id)
    const justa = divisaoCompleta ? Math.round((totalRetiradas * (m.participacao_pct ?? 0)) / 100) : null
    return {
      membro: m,
      retirou,
      aportou: doMembro(noPeriodo, 'aporte', m.id),
      pagouDoBolso: bolso(noPeriodo, m.id),
      reembolsado: doMembro(noPeriodo, 'reembolso', m.id),
      aReembolsar: Math.max(0, bolso(ateFim, m.id) - doMembro(ateFim, 'reembolso', m.id)),
      retiradaJusta: justa,
      diferenca: justa === null ? null : retirou - justa,
    }
  })
}

// ---------- Metas ----------

export type ProgressoMeta = {
  progresso: Centavos
  falta: Centavos
  porMes: Centavos
  projetado: Centavos | null
  situacao: 'no_ritmo' | 'abaixo' | null
  concluida: boolean
  vencida: boolean
}

export function progressoMeta(meta: Meta, base: Base, hoje: DataISO): ProgressoMeta {
  const ate = hoje < meta.fim ? hoje : meta.fim
  let progresso: Centavos
  if (meta.tipo === 'caixa') progresso = caixa(base)
  else {
    const r = resumoPeriodo(base, meta.inicio, ate)
    progresso = meta.tipo === 'faturamento' ? r.entrou : r.sobrou
  }
  const falta = Math.max(0, meta.valor_alvo_centavos - progresso)
  const porMes = hoje > meta.fim ? falta : Math.ceil(falta / mesesAte(hoje, meta.fim))

  let projetado: Centavos | null = null
  let situacao: ProgressoMeta['situacao'] = null
  const decorridos = diasEntre(meta.inicio, hoje) + 1
  if (meta.tipo !== 'caixa' && decorridos >= 7 && hoje <= meta.fim) {
    const totais = diasEntre(meta.inicio, meta.fim) + 1
    projetado = Math.round((progresso / decorridos) * totais)
    situacao = projetado >= meta.valor_alvo_centavos ? 'no_ritmo' : 'abaixo'
  }
  return {
    progresso,
    falta,
    porMes,
    projetado,
    situacao,
    concluida: progresso >= meta.valor_alvo_centavos,
    vencida: hoje > meta.fim,
  }
}

// ---------- Parcelas ----------

export type ParcelaNova = { numero: number; rotulo: string; valor_centavos: Centavos; vencimento: DataISO | null }

export type CombinarPagamento = {
  total: Centavos
  sinal?: { tipo: 'pct' | 'valor'; valor: number } | null
  dataSinal?: DataISO | null
  parcelas: number
  primeiroVencimento?: DataISO | null
}

/** Divide o total em sinal + parcelas mensais. A soma é sempre exata; a sobra do arredondamento vai na última. */
export function gerarParcelas(c: CombinarPagamento): ParcelaNova[] {
  if (c.total <= 0) return []
  const out: ParcelaNova[] = []
  let sinal = 0
  if (c.sinal && c.sinal.valor > 0) {
    sinal = c.sinal.tipo === 'pct' ? Math.round((c.total * Math.min(c.sinal.valor, 100)) / 100) : Math.round(c.sinal.valor)
    sinal = Math.min(sinal, c.total)
    out.push({ numero: 0, rotulo: 'Sinal', valor_centavos: sinal, vencimento: c.dataSinal ?? null })
  }
  const resto = c.total - sinal
  if (resto <= 0) return out
  const n = Math.max(1, Math.floor(c.parcelas))
  const base = Math.floor(resto / n)
  const dia = c.primeiroVencimento ? Number(c.primeiroVencimento.slice(8, 10)) : undefined
  for (let i = 0; i < n; i++) {
    out.push({
      numero: i + 1,
      rotulo: n === 1 && sinal > 0 ? 'Restante' : `Parcela ${i + 1}`,
      valor_centavos: i === n - 1 ? resto - base * (n - 1) : base,
      vencimento: c.primeiroVencimento ? somarMeses(c.primeiroVencimento, i, dia) : null,
    })
  }
  return out
}
