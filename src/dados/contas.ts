import type { Cliente, ContaFixa, Empresa, Lancamento, Meta, RegistroFixa, Socio, Tipo } from './tipos'
import { diaNoMes, mesDe, mesesEntre, mesmoDiaMesAnterior, somarDias, somarMeses } from './datas'

// Todas as contas do app. Dinheiro sempre em centavos inteiros (arredonda só para mostrar).
// Funções puras, testadas em contas.test.ts. Mudou uma regra aqui, mude o teste.

export function comSinal(l: Lancamento): number {
  return l.tipo === 'entrada' ? l.valor : -l.valor
}

// Pendente = ainda vai acontecer (marcado como previsto ou com data futura).
export function pendente(l: Lancamento, hoje: string): boolean {
  return l.previsto || l.data > hoje
}

// Já aconteceu: não previsto e com data até hoje.
export function realizado(l: Lancamento, hoje: string): boolean {
  return !pendente(l, hoje)
}

const somar = (lista: Lancamento[]) => lista.reduce((s, l) => s + l.valor, 0)

// Caixa de hoje: saldo inicial + tudo o que já aconteceu a partir do dia do saldo inicial.
// Lançamentos antes desse dia são histórico (não mexem no caixa, para não contar duas vezes).
export function caixaHoje(lancamentos: Lancamento[], saldoInicial: Empresa['saldoInicial'], hoje: string): number {
  const base = saldoInicial?.valor ?? 0
  return lancamentos
    .filter((l) => realizado(l, hoje) && (!saldoInicial || l.data >= saldoInicial.data))
    .reduce((soma, l) => soma + comSinal(l), base)
}

// ---------- contas fixas ----------

export function ativaNoMes(c: ContaFixa, mes: string): boolean {
  return c.inicio <= mes && (!c.fim || mes <= c.fim)
}

// O que aparece nas listas: ativas neste mês ou que ainda vão começar (encerrada antes de começar some).
export function contasVisiveis(contas: ContaFixa[], mes: string): ContaFixa[] {
  return contas
    .filter((c) => !c.fim || (c.fim >= mes && c.fim >= c.inicio))
    .sort((a, b) => a.dia - b.dia || a.nome.localeCompare(b.nome))
}

// Funcionário = conta fixa da categoria Funcionários (lança sozinha no dia, como "Salário <nome>").
export const ehFuncionario = (c: ContaFixa) => c.categoria === 'funcionarios'
export function nomeFuncionario(c: ContaFixa): string {
  return c.nome.startsWith('Salário ') ? c.nome.slice('Salário '.length).trim() || c.nome : c.nome
}
export const contaDoFuncionario = (nome: string) => `Salário ${nome.trim()}`

// Custos fixos do mês = soma das contas fixas ativas naquele mês.
export function custosFixosDoMes(contas: ContaFixa[], mes: string): number {
  return contas.filter((c) => ativaNoMes(c, mes)).reduce((s, c) => s + c.valor, 0)
}

export type Ocorrencia = { conta: ContaFixa; mes: string; data: string; atrasada: boolean }

const chaveRegistro = (fixaId: string, mes: string) => `${fixaId}|${mes}`

// Ocorrências ainda sem registro (nem lançadas nem puladas) com vencimento até "ate".
// Vencida e não paga = atrasada (continua contando).
export function ocorrenciasPendentes(contas: ContaFixa[], registros: RegistroFixa[], hoje: string, ate: string): Ocorrencia[] {
  const feitos = new Set(registros.map((r) => chaveRegistro(r.fixaId, r.mes)))
  const lista: Ocorrencia[] = []
  for (const conta of contas) {
    const ultimo = conta.fim && conta.fim < mesDe(ate) ? conta.fim : mesDe(ate)
    for (const mes of mesesEntre(conta.inicio, ultimo)) {
      const data = diaNoMes(mes, conta.dia)
      if (data > ate || feitos.has(chaveRegistro(conta.id, mes))) continue
      lista.push({ conta, mes, data, atrasada: data < hoje })
    }
  }
  return lista.sort((a, b) => a.data.localeCompare(b.data) || a.conta.nome.localeCompare(b.conta.nome))
}

// O que a geração automática lança hoje: contas com "lançar sozinho" já vencidas e sem registro.
// No banco, a função gerar_contas_fixas faz a mesma conta (supabase/schema.sql).
export function ocorrenciasParaGerar(contas: ContaFixa[], registros: RegistroFixa[], hoje: string): Ocorrencia[] {
  return ocorrenciasPendentes(contas.filter((c) => c.lancarSozinho), registros, hoje, hoje)
}

// ---------- projeção ----------

export type ItemProjecao = {
  chave: string
  tipo: Tipo
  valor: number
  data: string // dia em que conta (atrasado conta como hoje)
  vence: string // data original
  atrasado: boolean
  lancamento?: Lancamento
  ocorrencia?: Ocorrencia
  saldoDepois: number
}

export type Projecao = {
  ate: string
  entra: number
  sai: number
  saldoFinal: number
  itens: ItemProjecao[]
  menor: { data: string; saldo: number; agora: boolean } // ponto mais baixo (agora ou no fim de cada dia)
  primeiroNegativo: { data: string; saldo: number } | null
}

// Projeção = caixa hoje + previstos até o dia limite + contas fixas ainda não lançadas no período,
// inclusive as atrasadas (contadas como hoje). A ocorrência já lançada (ou pulada) sai da projeção.
export function projetar(
  lancamentos: Lancamento[], contas: ContaFixa[], registros: RegistroFixa[],
  saldoInicial: Empresa['saldoInicial'], hoje: string, dias: number,
): Projecao {
  const ate = somarDias(hoje, dias)
  const base: Omit<ItemProjecao, 'saldoDepois'>[] = [
    ...lancamentos
      .filter((l) => pendente(l, hoje) && l.data <= ate)
      .map((l) => ({ chave: l.id, tipo: l.tipo, valor: l.valor, data: l.data < hoje ? hoje : l.data, vence: l.data, atrasado: l.data < hoje, lancamento: l })),
    ...ocorrenciasPendentes(contas, registros, hoje, ate)
      .map((o) => ({ chave: `fixa:${o.conta.id}:${o.mes}`, tipo: 'saida' as const, valor: o.conta.valor, data: o.atrasada ? hoje : o.data, vence: o.data, atrasado: o.atrasada, ocorrencia: o })),
  ]
  base.sort((a, b) => a.data.localeCompare(b.data) || a.vence.localeCompare(b.vence) || a.chave.localeCompare(b.chave))

  const caixa = caixaHoje(lancamentos, saldoInicial, hoje)
  let saldo = caixa
  let entra = 0
  let sai = 0
  const fimDoDia = new Map<string, number>([[hoje, saldo]])
  const itens = base.map((i) => {
    saldo += i.tipo === 'entrada' ? i.valor : -i.valor
    if (i.tipo === 'entrada') entra += i.valor
    else sai += i.valor
    fimDoDia.set(i.data, saldo)
    return { ...i, saldoDepois: saldo }
  })
  // O caixa de agora também conta: um recebimento atrasado não pode esconder que hoje o caixa é menor.
  let menor = { data: hoje, saldo: caixa, agora: true }
  let primeiroNegativo: Projecao['primeiroNegativo'] = caixa < 0 ? { data: hoje, saldo: caixa } : null
  for (const [data, valor] of fimDoDia) {
    if (valor < menor.saldo) menor = { data, saldo: valor, agora: false }
    if (valor < 0 && !primeiroNegativo) primeiroNegativo = { data, saldo: valor }
  }
  return { ate, entra, sai, saldoFinal: saldo, itens, menor, primeiroNegativo }
}

// ---------- resultado ----------

// Entradas sem aporte (dinheiro de quem é dono não é venda) e saídas sem retirada.
const RECEITA = (l: Lancamento) => l.tipo === 'entrada' && l.categoria !== 'aporte'
const DESPESA = (l: Lancamento) => l.tipo === 'saida' && l.categoria !== 'retirada'
export const VARIAVEIS = ['material', 'ferragens', 'transporte', 'mao_de_obra']

export type Resultado = { entradas: number; saidas: number; lucro: number; margem: number | null }

// Resultado de um período (de/ate inclusive), só com o que já aconteceu.
export function resultado(lancamentos: Lancamento[], de: string, ate: string, hoje: string): Resultado {
  const lista = lancamentos.filter((l) => realizado(l, hoje) && l.data >= de && l.data <= ate)
  const entradas = somar(lista.filter(RECEITA))
  const saidas = somar(lista.filter(DESPESA))
  const lucro = entradas - saidas
  return { entradas, saidas, lucro, margem: entradas > 0 ? lucro / entradas : null }
}

// Resultado do mês até hoje e o mesmo período do mês anterior (do dia 1 até o mesmo dia).
export function resultadoDoMes(lancamentos: Lancamento[], hoje: string): { atual: Resultado; anterior: Resultado; ateAnterior: string } {
  const mes = mesDe(hoje)
  const ateAnterior = mesmoDiaMesAnterior(hoje)
  return {
    atual: resultado(lancamentos, `${mes}-01`, hoje, hoje),
    anterior: resultado(lancamentos, `${mesDe(ateAnterior)}-01`, ateAnterior, hoje),
    ateAnterior,
  }
}

export type Margem =
  | { ok: true; margem: number; entradas: number; variaveis: number; meses: string[] }
  | { ok: false; motivo: 'sem_dados' | 'variaveis_maiores' }

// Margem de contribuição = 1 − variáveis ÷ entradas, com os últimos 3 meses completos que tiveram entrada.
export function margemDeContribuicao(lancamentos: Lancamento[], hoje: string): Margem {
  const atual = mesDe(hoje)
  const primeiro = lancamentos.reduce((m, l) => (l.data < m ? l.data : m), hoje).slice(0, 7)
  let entradas = 0
  let variaveis = 0
  const meses: string[] = []
  for (let mes = somarMeses(atual, -1); mes >= primeiro && meses.length < 3; mes = somarMeses(mes, -1)) {
    const doMes = lancamentos.filter((l) => mesDe(l.data) === mes && realizado(l, hoje))
    const e = somar(doMes.filter(RECEITA))
    if (e === 0) continue
    entradas += e
    variaveis += somar(doMes.filter((l) => l.tipo === 'saida' && VARIAVEIS.includes(l.categoria ?? '')))
    meses.push(mes)
  }
  if (meses.length === 0) return { ok: false, motivo: 'sem_dados' }
  if (variaveis >= entradas) return { ok: false, motivo: 'variaveis_maiores' }
  return { ok: true, margem: (entradas - variaveis) / entradas, entradas, variaveis, meses }
}

// Ponto de equilíbrio (Sebrae): custos fixos ÷ margem de contribuição, em centavos, arredondado para cima.
// Conta com inteiros grandes para não perder centavo: custos × entradas ÷ (entradas − variáveis).
export function pontoDeEquilibrio(custosFixos: number, m: Margem): number | null {
  if (!m.ok || custosFixos <= 0) return null
  const num = BigInt(custosFixos) * BigInt(m.entradas)
  const den = BigInt(m.entradas - m.variaveis)
  return Number((num + den - 1n) / den)
}

// Sugestão de meta: o valor para pagar as contas, arredondado para cima em mil reais.
export function sugerirMeta(pe: number | null): number | null {
  if (!pe) return null
  return Math.ceil(pe / 100_000) * 100_000
}

export type SituacaoMeta = {
  valor: number
  entrou: number
  falta: number // nunca negativo
  parte: number // 0 a 1, para a barra
  batida: boolean
  vencida: boolean // o prazo acabou
  mesesRestantes: number // contando o atual (0 depois do prazo)
  porMes: number | null // quanto precisa entrar por mês até o prazo (para cima); null se batida ou vencida
  ritmo: number // média por mês desde o início
  chegaEm: string | null // AAAA-MM em que chega no ritmo de agora (null sem entradas ou já batida)
  noPrazo: boolean // no ritmo de agora chega até o prazo
}

// Meta com prazo: entradas (sem aporte) já recebidas do dia em que foi criada até o fim do prazo.
// Meses contados pelo calendário, sempre contando o mês atual (o do começo e o do prazo entram).
export function situacaoMeta(lancamentos: Lancamento[], meta: Meta, hoje: string): SituacaoMeta {
  const entrou = somar(lancamentos.filter((l) => RECEITA(l) && realizado(l, hoje) && l.data >= meta.inicio && l.data <= meta.fim))
  const falta = Math.max(0, meta.valor - entrou)
  const batida = entrou >= meta.valor
  const vencida = hoje > meta.fim
  const mesFim = mesDe(meta.fim)
  const mesesRestantes = vencida ? 0 : Math.max(1, mesesEntre(mesDe(hoje), mesFim).length)
  const porMes = batida || vencida ? null : Math.ceil(falta / mesesRestantes)
  const decorridos = Math.max(1, mesesEntre(mesDe(meta.inicio), vencida ? mesFim : mesDe(hoje)).length)
  const ritmo = Math.round(entrou / decorridos)
  let chegaEm: string | null = null
  if (!batida && entrou > 0) {
    // Meses (desde o início) para chegar no valor nesse ritmo, com inteiros: teto(valor × decorridos ÷ entrou).
    const meses = Math.floor((meta.valor * decorridos + entrou - 1) / entrou)
    chegaEm = somarMeses(mesDe(meta.inicio), meses - 1)
  }
  return {
    valor: meta.valor, entrou, falta, parte: Math.min(1, entrou / meta.valor), batida, vencida, mesesRestantes, porMes, ritmo, chegaEm,
    noPrazo: batida || (chegaEm !== null && chegaEm <= mesFim),
  }
}

// Fim do mês como data (prazo da meta).
export function fimDoMes(mes: string): string {
  return diaNoMes(mes, 31)
}

// Fôlego: quantos meses de contas fixas o caixa de hoje paga. Sem contas fixas, não há o que mostrar.
export function folego(caixa: number, custosFixos: number): number | null {
  if (custosFixos <= 0) return null
  return Math.max(0, caixa) / custosFixos
}

export type Mes = { mes: string; entradas: number; saidas: number; parcial: boolean }

// Últimos meses (até 6): só meses completos com dados, mais o atual (parcial, até hoje).
export function ultimosMeses(lancamentos: Lancamento[], hoje: string, quantos = 6): Mes[] {
  const atual = mesDe(hoje)
  const feitos = lancamentos.filter((l) => realizado(l, hoje))
  if (feitos.length === 0) return []
  const primeiro = feitos.reduce((m, l) => (l.data < m ? l.data : m), hoje).slice(0, 7)
  const de = primeiro > somarMeses(atual, -(quantos - 1)) ? primeiro : somarMeses(atual, -(quantos - 1))
  return mesesEntre(de, atual).map((mes) => {
    const r = resultado(feitos, `${mes}-01`, diaNoMes(mes, 31), hoje)
    return { mes, entradas: r.entradas, saidas: r.saidas, parcial: mes === atual }
  })
}

// ---------- categorias e pessoas ----------

export type LinhaCategoria = { categoria: string | null; total: number; parte: number }

export function porCategoria(lancamentos: Lancamento[], mes: string, tipo: Tipo, hoje: string): LinhaCategoria[] {
  const lista = lancamentos.filter((l) => mesDe(l.data) === mes && l.tipo === tipo && realizado(l, hoje))
  const total = somar(lista)
  const mapa = new Map<string | null, number>()
  for (const l of lista) mapa.set(l.categoria, (mapa.get(l.categoria) ?? 0) + l.valor)
  return [...mapa.entries()]
    .map(([categoria, valor]) => ({ categoria, total: valor, parte: total ? valor / total : 0 }))
    .sort((a, b) => b.total - a.total)
}

export type LinhaSocio = { socio: Socio; entradas: number; saidas: number; retiradas: number; quantidade: number }

// Quanto cada pessoa lançou no mês: entradas, saídas (sem retirada) e retiradas.
export function porSocio(lancamentos: Lancamento[], socios: Socio[], mes: string, hoje: string): LinhaSocio[] {
  return socios.map((socio) => {
    const lista = lancamentos.filter((l) => l.socioId === socio.id && mesDe(l.data) === mes && realizado(l, hoje))
    return {
      socio,
      entradas: somar(lista.filter((l) => l.tipo === 'entrada')),
      saidas: somar(lista.filter(DESPESA)),
      retiradas: somar(lista.filter((l) => l.tipo === 'saida' && l.categoria === 'retirada')),
      quantidade: lista.length,
    }
  })
}

// Material como parte das entradas do mês (sem aporte). Sem entradas, não há porcentagem.
export function materialSobreEntradas(lancamentos: Lancamento[], mes: string, hoje: string): number | null {
  const doMes = lancamentos.filter((l) => mesDe(l.data) === mes && realizado(l, hoje))
  const entradas = somar(doMes.filter(RECEITA))
  if (entradas === 0) return null
  return somar(doMes.filter((l) => l.tipo === 'saida' && l.categoria === 'material')) / entradas
}

// ---------- clientes ----------

export type ResumoCliente = { entrou: number; gastou: number; lucro: number; margem: number | null; aReceber: number; quantidade: number }

// Quanto o cliente deu: entradas e saídas que já aconteceram (sem aporte e sem retirada) e o que ainda vai entrar.
export function resumoCliente(lancamentos: Lancamento[], clienteId: string, hoje: string): ResumoCliente {
  const doCliente = lancamentos.filter((l) => l.clienteId === clienteId)
  const feitos = doCliente.filter((l) => realizado(l, hoje))
  const entrou = somar(feitos.filter(RECEITA))
  const gastou = somar(feitos.filter(DESPESA))
  const lucro = entrou - gastou
  const aReceber = somar(doCliente.filter((l) => RECEITA(l) && pendente(l, hoje)))
  return { entrou, gastou, lucro, margem: entrou > 0 ? lucro / entrou : null, aReceber, quantidade: doCliente.length }
}

// Último movimento do cliente: o lançamento mais novo dele ou, sem lançamento, quando foi criado.
function movimento(c: Cliente, lancamentos: Lancamento[]): string {
  return lancamentos.reduce((m, l) => (l.clienteId === c.id && l.criadoEm > m ? l.criadoEm : m), c.criadoEm)
}

// Clientes do movimento mais recente para o mais antigo (lista da Empresa e folha de escolher).
export function clientesRecentes(clientes: Cliente[], lancamentos: Lancamento[]): Cliente[] {
  const quando = new Map(clientes.map((c) => [c.id, movimento(c, lancamentos)]))
  return [...clientes].sort((a, b) => quando.get(b.id)!.localeCompare(quando.get(a.id)!) || a.nome.localeCompare(b.nome))
}

export type LinhaCliente = ResumoCliente & { cliente: Cliente }

export function porCliente(lancamentos: Lancamento[], clientes: Cliente[], hoje: string): LinhaCliente[] {
  return clientesRecentes(clientes, lancamentos).map((cliente) => ({ cliente, ...resumoCliente(lancamentos, cliente.id, hoje) }))
}
