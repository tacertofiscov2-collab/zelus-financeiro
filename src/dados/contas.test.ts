import { describe, expect, it } from 'vitest'
import {
  caixaHoje, clientesRecentes, contaDoFuncionario, contasVisiveis, custosFixosDoMes, ehFuncionario, fimDoMes, folego,
  margemDeContribuicao, materialSobreEntradas, nomeFuncionario, ocorrenciasParaGerar, ocorrenciasPendentes, pontoDeEquilibrio,
  porCategoria, porCliente, porSocio, projetar, resultadoDoMes, resumoCliente, situacaoMeta, sugerirMeta, ultimosMeses,
} from './contas'
import { diaMes, diaNoMes, mesesEntre, mesmoDiaMesAnterior, somarMeses, ultimoDia } from './datas'
import { porcentagem, reaisCurto } from './formatar'
import type { Cliente, ContaFixa, Lancamento, RegistroFixa } from './tipos'

let n = 0
function l(parcial: Partial<Lancamento>): Lancamento {
  n += 1
  return {
    id: `l${n}`, tipo: 'saida', valor: 10000, categoria: null, descricao: '', data: '2026-12-10',
    previsto: false, socioId: 'a', origem: 'manual', criadoEm: `2026-12-01T10:00:0${n % 10}Z`, ...parcial,
  }
}

function fixa(parcial: Partial<ContaFixa>): ContaFixa {
  n += 1
  return {
    id: `f${n}`, socioId: 'a', nome: 'Aluguel', valor: 250000, categoria: 'galpao', dia: 10, inicio: '2026-10', fim: null,
    valorVaria: false, lancarSozinho: true, criadoEm: '2026-10-01T10:00:00Z', ...parcial,
  }
}

const lancada = (c: ContaFixa, mes: string): RegistroFixa => ({ fixaId: c.id, mes, situacao: 'lancada', lancamentoId: `x-${c.id}-${mes}`, socioId: c.socioId })
const pulada = (c: ContaFixa, mes: string): RegistroFixa => ({ ...lancada(c, mes), situacao: 'pulada', lancamentoId: null })

const HOJE = '2026-12-20'

describe('datas', () => {
  it('meses por calendário, com virada de ano, fevereiro e ano bissexto', () => {
    expect(somarMeses('2026-12', 1)).toBe('2027-01')
    expect(somarMeses('2027-01', -1)).toBe('2026-12')
    expect(mesesEntre('2026-11', '2027-02')).toEqual(['2026-11', '2026-12', '2027-01', '2027-02'])
    expect(ultimoDia('2027-02')).toBe(28)
    expect(ultimoDia('2028-02')).toBe(29)
    expect(ultimoDia('2026-04')).toBe(30)
    expect(diaNoMes('2027-02', 31)).toBe('2027-02-28')
    expect(diaNoMes('2028-02', 30)).toBe('2028-02-29')
    expect(diaNoMes('2026-04', 31)).toBe('2026-04-30')
    expect(mesmoDiaMesAnterior('2027-03-31')).toBe('2027-02-28')
    expect(mesmoDiaMesAnterior('2028-03-30')).toBe('2028-02-29')
    expect(mesmoDiaMesAnterior('2027-01-15')).toBe('2026-12-15')
    expect(diaMes('2027-01-20')).toBe('20/01')
  })

  it('porcentagem sem casas, ou uma casa abaixo de 10%', () => {
    expect(porcentagem(0.1834)).toBe('18%')
    expect(porcentagem(0.075)).toBe('7,5%')
    expect(porcentagem(0.0996)).toBe('10%')
    expect(porcentagem(0)).toBe('0%')
    expect(reaisCurto(1234567).replace(/\s/g, ' ')).toBe('R$ 12.346')
    expect(reaisCurto(99999).replace(/\s/g, ' ')).toBe('R$ 999,99')
  })
})

describe('caixa', () => {
  it('soma entradas e tira saídas a partir do saldo inicial', () => {
    const lista = [
      l({ tipo: 'entrada', valor: 500000, data: '2026-12-18' }),
      l({ tipo: 'saida', valor: 48000, data: '2026-12-19' }),
      l({ tipo: 'saida', valor: 99900, data: '2026-11-30' }), // antes do saldo inicial: só histórico
      l({ tipo: 'saida', valor: 70000, data: '2026-12-28', previsto: true }), // futuro: não entra
      l({ tipo: 'saida', valor: 70000, data: '2026-12-21' }), // data futura sem marcar previsto: não entra
    ]
    expect(caixaHoje(lista, { valor: 100000, data: '2026-12-01' }, HOJE)).toBe(100000 + 500000 - 48000)
  })

  it('previsto atrasado não entra no caixa até ser confirmado', () => {
    expect(caixaHoje([l({ tipo: 'entrada', valor: 5000, data: '2026-12-15', previsto: true })], null, HOJE)).toBe(0)
  })
})

describe('contas fixas', () => {
  it('dia 31 cai no último dia em fevereiro (e no bissexto)', () => {
    const c = fixa({ dia: 31, inicio: '2027-01' })
    expect(ocorrenciasPendentes([c], [], '2027-01-05', '2027-03-31').map((o) => o.data)).toEqual(['2027-01-31', '2027-02-28', '2027-03-31'])
    expect(ocorrenciasPendentes([fixa({ dia: 30, inicio: '2028-02' })], [], '2028-02-01', '2028-02-29').map((o) => o.data)).toEqual(['2028-02-29'])
  })

  it('conta criada no meio do mês não gera o mês anterior', () => {
    const c = fixa({ dia: 5, inicio: '2026-12' })
    expect(ocorrenciasParaGerar([c], [], HOJE).map((o) => o.mes)).toEqual(['2026-12'])
    const proximo = fixa({ dia: 5, inicio: '2027-01' })
    expect(ocorrenciasParaGerar([proximo], [], HOJE)).toEqual([])
  })

  it('gera todos os meses vencidos que faltam, só uma vez', () => {
    const c = fixa({ dia: 10, inicio: '2026-10' })
    expect(ocorrenciasParaGerar([c], [], HOJE).map((o) => o.data)).toEqual(['2026-10-10', '2026-11-10', '2026-12-10'])
    const registros = ['2026-10', '2026-11', '2026-12'].map((m) => lancada(c, m))
    expect(ocorrenciasParaGerar([c], registros, HOJE)).toEqual([]) // o segundo aparelho não gera de novo
  })

  it('lançamento apagado ou mês pulado não volta (o registro fica)', () => {
    const c = fixa({ dia: 10, inicio: '2026-12' })
    expect(ocorrenciasParaGerar([c], [lancada(c, '2026-12')], HOJE)).toEqual([])
    expect(ocorrenciasParaGerar([c], [pulada(c, '2026-12')], HOJE)).toEqual([])
    expect(ocorrenciasPendentes([c], [pulada(c, '2026-12')], HOJE, '2027-01-19').map((o) => o.mes)).toEqual(['2027-01'])
  })

  it('conta encerrada para de gerar a partir do mês seguinte', () => {
    const c = fixa({ dia: 5, inicio: '2026-10', fim: '2026-11' })
    expect(ocorrenciasParaGerar([c], [], HOJE).map((o) => o.mes)).toEqual(['2026-10', '2026-11'])
    expect(custosFixosDoMes([c], '2026-11')).toBe(250000)
    expect(custosFixosDoMes([c], '2026-12')).toBe(0)
  })

  it('valor que muda não lança sozinho: fica a pagar e atrasa depois do dia', () => {
    const luz = fixa({ nome: 'Luz', dia: 15, valor: 65000, valorVaria: true, lancarSozinho: false, inicio: '2026-12' })
    expect(ocorrenciasParaGerar([luz], [], HOJE)).toEqual([])
    const [dez, jan] = ocorrenciasPendentes([luz], [], HOJE, '2027-01-19')
    expect(dez).toMatchObject({ mes: '2026-12', atrasada: true })
    expect(jan).toMatchObject({ mes: '2027-01', atrasada: false, data: '2027-01-15' })
  })

  it('custos fixos do mês somam só as contas ativas naquele mês', () => {
    const lista = [fixa({ valor: 100000, inicio: '2026-10' }), fixa({ valor: 30000, inicio: '2027-01' }), fixa({ valor: 5000, inicio: '2026-01', fim: '2026-11' })]
    expect(custosFixosDoMes(lista, '2026-12')).toBe(100000)
    expect(custosFixosDoMes(lista, '2027-01')).toBe(130000)
  })
})

describe('projeção', () => {
  it('soma o que vem pela frente com saldo depois de cada item, incluindo atrasados (como hoje)', () => {
    const lista = [
      l({ tipo: 'entrada', valor: 100000, data: '2026-12-01' }),
      l({ tipo: 'entrada', valor: 300000, data: '2026-12-15', previsto: true }), // atrasado
      l({ tipo: 'saida', valor: 120000, data: '2026-12-30', previsto: true }),
      l({ tipo: 'saida', valor: 50000, data: '2027-02-10', previsto: true }), // fora dos 30 dias
    ]
    const p = projetar(lista, [], [], null, HOJE, 30)
    expect(p.ate).toBe('2027-01-19')
    expect(p.entra).toBe(300000)
    expect(p.sai).toBe(120000)
    expect(p.saldoFinal).toBe(100000 + 300000 - 120000)
    expect(p.itens.map((i) => i.saldoDepois)).toEqual([400000, 280000])
    expect(p.itens[0]).toMatchObject({ atrasado: true, data: HOJE, vence: '2026-12-15' })
    expect(projetar(lista, [], [], null, HOJE, 60).itens).toHaveLength(3)
  })

  it('conta fixa atrasada entra como hoje e a futura no dia dela', () => {
    const luz = fixa({ dia: 15, valor: 60000, valorVaria: true, lancarSozinho: false, inicio: '2026-12' })
    const p = projetar([l({ tipo: 'entrada', valor: 100000, data: '2026-12-01' })], [luz], [], null, HOJE, 30)
    expect(p.itens.map((i) => [i.data, i.valor, i.atrasado])).toEqual([[HOJE, 60000, true], ['2027-01-15', 60000, false]])
    expect(p.saldoFinal).toBe(100000 - 120000)
    expect(p.primeiroNegativo).toEqual({ data: '2027-01-15', saldo: -20000 })
    expect(p.menor).toEqual({ data: '2027-01-15', saldo: -20000, agora: false })
  })

  it('não conta em dobro: a ocorrência já lançada sai da projeção', () => {
    const aluguel = fixa({ dia: 10, valor: 250000, inicio: '2026-12' })
    const pago = l({ valor: 250000, data: '2026-12-10', fixaId: aluguel.id, fixaMes: '2026-12' })
    const p = projetar([l({ tipo: 'entrada', valor: 500000, data: '2026-12-01' }), pago], [aluguel], [lancada(aluguel, '2026-12')], null, HOJE, 30)
    expect(p.itens.map((i) => i.vence)).toEqual(['2027-01-10'])
    expect(p.saldoFinal).toBe(500000 - 250000 - 250000)
    // Lançamento fixo mudado para data futura: entra uma vez só, como previsto.
    const adiado = { ...pago, data: '2026-12-28', previsto: true }
    const q = projetar([l({ tipo: 'entrada', valor: 500000, data: '2026-12-01' }), adiado], [aluguel], [lancada(aluguel, '2026-12')], null, HOJE, 30)
    expect(q.itens.map((i) => i.vence)).toEqual(['2026-12-28', '2027-01-10'])
  })

  it('ponto mais baixo sem ficar negativo', () => {
    const lista = [l({ tipo: 'entrada', valor: 100000, data: '2026-12-01' }), l({ valor: 30000, data: '2026-12-22', previsto: true }), l({ tipo: 'entrada', valor: 50000, data: '2026-12-23', previsto: true })]
    const p = projetar(lista, [], [], null, HOJE, 60)
    expect(p.primeiroNegativo).toBeNull()
    expect(p.menor).toEqual({ data: '2026-12-22', saldo: 70000, agora: false })
  })

  it('recebimento atrasado não esconde o caixa de agora; caixa negativo avisa hoje', () => {
    const lista = [l({ tipo: 'entrada', valor: 100000, data: '2026-12-01' }), l({ tipo: 'entrada', valor: 50000, data: '2026-12-15', previsto: true })]
    expect(projetar(lista, [], [], null, HOJE, 60).menor).toEqual({ data: HOJE, saldo: 100000, agora: true })
    const negativo = projetar([l({ valor: 1000, data: '2026-12-01' }), l({ tipo: 'entrada', valor: 5000, data: '2026-12-15', previsto: true })], [], [], null, HOJE, 60)
    expect(negativo.primeiroNegativo).toEqual({ data: HOJE, saldo: -1000 })
  })
})

describe('meta com prazo', () => {
  const lista = [
    l({ tipo: 'entrada', valor: 100000, data: '2026-12-01' }), // antes de a meta começar
    l({ tipo: 'entrada', valor: 500000, data: '2026-12-05' }),
    l({ tipo: 'entrada', valor: 300000, data: '2026-12-12', categoria: 'aporte' }), // aporte não é venda
    l({ tipo: 'entrada', valor: 200000, data: '2026-12-27', previsto: true }), // ainda não entrou
    l({ tipo: 'saida', valor: 90000, data: '2026-12-06' }),
  ]
  it('prazo neste mês: conta do dia em que foi criada, falta e por mês = falta', () => {
    const s = situacaoMeta(lista, { valor: 1000000, inicio: '2026-12-03', fim: '2026-12-31' }, HOJE)
    expect(s).toMatchObject({ entrou: 500000, falta: 500000, parte: 0.5, batida: false, vencida: false, mesesRestantes: 1, porMes: 500000, ritmo: 500000, chegaEm: '2027-01', noPrazo: false })
  })
  it('prazo vencido: para de contar no fim do prazo e diz se bateu', () => {
    const antes = [
      l({ tipo: 'entrada', valor: 300000, data: '2026-10-15' }),
      l({ tipo: 'entrada', valor: 50000, data: '2026-11-20' }),
      l({ tipo: 'entrada', valor: 500000, data: '2026-12-05' }), // depois do prazo
    ]
    const s = situacaoMeta(antes, { valor: 400000, inicio: '2026-10-10', fim: '2026-11-30' }, HOJE)
    expect(s).toMatchObject({ entrou: 350000, falta: 50000, batida: false, vencida: true, mesesRestantes: 0, porMes: null, ritmo: 175000 })
    expect(situacaoMeta(antes, { valor: 300000, inicio: '2026-10-10', fim: '2026-11-30' }, HOJE)).toMatchObject({ batida: true, vencida: true, falta: 0 })
  })
  it('meta batida: nunca falta negativo e não pede mais nada por mês', () => {
    const s = situacaoMeta(lista, { valor: 400000, inicio: '2026-12-02', fim: '2027-02-28' }, HOJE)
    expect(s).toMatchObject({ entrou: 500000, falta: 0, parte: 1, batida: true, porMes: null, chegaEm: null, noPrazo: true })
  })
  it('começou hoje sem entradas: tudo por fazer, sem ritmo', () => {
    const s = situacaoMeta(lista, { valor: 1200000, inicio: HOJE, fim: '2027-03-31' }, HOJE)
    expect(s).toMatchObject({ entrou: 0, falta: 1200000, mesesRestantes: 4, porMes: 300000, ritmo: 0, chegaEm: null, noPrazo: false })
  })
  it('virada de ano: conta os meses pelo calendário e arredonda o por mês para cima', () => {
    const virada = [l({ tipo: 'entrada', valor: 600000, data: '2026-11-15' }), l({ tipo: 'entrada', valor: 300001, data: '2026-12-05' })]
    const s = situacaoMeta(virada, { valor: 1800000, inicio: '2026-11-10', fim: '2027-01-31' }, HOJE)
    expect(s).toMatchObject({ entrou: 900001, falta: 899999, mesesRestantes: 2, porMes: 450000, ritmo: 450001, chegaEm: '2027-02', noPrazo: false })
    // No ritmo, 900.001 em 2 meses chega nos 1.800.000 em 4 meses: fevereiro. Com 1.200.000 em 2 meses, chega em janeiro (no prazo).
    const rapido = [l({ tipo: 'entrada', valor: 1200000, data: '2026-12-05' })]
    expect(situacaoMeta(rapido, { valor: 1800000, inicio: '2026-11-10', fim: '2027-01-31' }, HOJE)).toMatchObject({ chegaEm: '2027-01', noPrazo: true })
    expect(fimDoMes('2027-02')).toBe('2027-02-28')
    expect(fimDoMes('2028-02')).toBe('2028-02-29')
  })
  it('sugestão: o valor para pagar as contas, para cima em mil', () => {
    expect(sugerirMeta(1085956)).toBe(1100000)
    expect(sugerirMeta(null)).toBeNull()
  })
})

describe('clientes', () => {
  const ana: Cliente = { id: 'c-ana', nome: 'Ana', socioId: 'a', criadoEm: '2026-10-01T10:00:00Z', concluidoEm: null }
  const pedro: Cliente = { id: 'c-pedro', nome: 'Pedro', socioId: 'b', criadoEm: '2026-11-01T10:00:00Z', concluidoEm: '2026-12-01T10:00:00Z' }
  const novo: Cliente = { id: 'c-novo', nome: 'Novo', socioId: 'a', criadoEm: '2026-12-15T10:00:00Z', concluidoEm: null }
  const lista = [
    l({ tipo: 'entrada', valor: 700000, categoria: 'sinal', clienteId: ana.id, data: '2026-10-05', criadoEm: '2026-10-05T10:00:00Z' }),
    l({ tipo: 'saida', valor: 235000, categoria: 'material', clienteId: ana.id, data: '2026-10-06', criadoEm: '2026-12-18T10:00:00Z' }),
    l({ tipo: 'entrada', valor: 700000, categoria: 'pagamento', clienteId: ana.id, data: '2026-12-25', previsto: true }), // ainda vai entrar
    l({ tipo: 'entrada', valor: 150000, categoria: 'pagamento', clienteId: ana.id, data: '2026-12-17', previsto: true }), // atrasado
    l({ tipo: 'saida', valor: 200000, categoria: 'retirada', clienteId: ana.id, data: '2026-10-07' }), // retirada não é gasto
    l({ tipo: 'saida', valor: 120000, categoria: 'material', clienteId: pedro.id, data: '2026-11-03', criadoEm: '2026-11-03T10:00:00Z' }),
    l({ tipo: 'saida', valor: 99000, categoria: 'material', data: '2026-11-04' }), // da marcenaria
  ]
  it('previsto não conta como realizado: vai para o a receber', () => {
    expect(resumoCliente(lista, ana.id, HOJE)).toEqual({ entrou: 700000, gastou: 235000, lucro: 465000, margem: 465000 / 700000, aReceber: 850000, quantidade: 5 })
  })
  it('só gasto: lucro negativo e sem margem', () => {
    expect(resumoCliente(lista, pedro.id, HOJE)).toMatchObject({ entrou: 0, gastou: 120000, lucro: -120000, margem: null, aReceber: 0 })
  })
  it('cliente sem lançamento: tudo zero', () => {
    expect(resumoCliente(lista, novo.id, HOJE)).toEqual({ entrou: 0, gastou: 0, lucro: 0, margem: null, aReceber: 0, quantidade: 0 })
  })
  it('concluído continua nas contas; a lista vem do movimento mais recente para o mais antigo', () => {
    const linhas = porCliente(lista, [pedro, ana, novo], HOJE)
    expect(linhas.map((x) => x.cliente.nome)).toEqual(['Ana', 'Novo', 'Pedro'])
    expect(linhas.find((x) => x.cliente.id === pedro.id)).toMatchObject({ gastou: 120000, lucro: -120000 })
    expect(clientesRecentes([novo, pedro], [])).toEqual([novo, pedro])
  })
})

describe('funcionários', () => {
  it('são as contas fixas da categoria Funcionários, com o nome sem "Salário"', () => {
    const fernando = fixa({ nome: contaDoFuncionario(' Fernando '), categoria: 'funcionarios', dia: 20 })
    const luz = fixa({ nome: 'Luz' })
    expect(fernando.nome).toBe('Salário Fernando')
    expect([fernando, luz].filter(ehFuncionario)).toEqual([fernando])
    expect(nomeFuncionario(fernando)).toBe('Fernando')
    expect(nomeFuncionario(fixa({ nome: 'Ajudante', categoria: 'funcionarios' }))).toBe('Ajudante')
    // Desligado (fim neste mês) ainda aparece até o fim do mês; encerrado antes de começar some.
    const desligado = fixa({ nome: 'Salário Túlio', categoria: 'funcionarios', fim: '2026-12' })
    const nunca = fixa({ nome: 'Salário X', categoria: 'funcionarios', inicio: '2027-01', fim: '2026-12' })
    expect(contasVisiveis([fernando, desligado, nunca], '2026-12')).toHaveLength(2)
    expect(contasVisiveis([fernando, desligado, nunca], '2027-01')).toEqual([fernando])
  })
})

describe('margem e ponto de equilíbrio', () => {
  it('usa os últimos 3 meses completos com entrada', () => {
    const lista = [
      l({ tipo: 'entrada', valor: 1000000, data: '2026-08-10' }), // fora: já tem 3 meses mais novos
      l({ valor: 900000, data: '2026-08-11', categoria: 'material' }),
      l({ tipo: 'entrada', valor: 1000000, data: '2026-09-10' }),
      l({ valor: 200000, data: '2026-09-11', categoria: 'material' }),
      l({ tipo: 'entrada', valor: 1000000, data: '2026-10-10' }),
      l({ valor: 100000, data: '2026-10-11', categoria: 'ferragens' }),
      l({ valor: 400000, data: '2026-10-11', categoria: 'galpao' }), // fixa: não é variável
      l({ tipo: 'entrada', valor: 2000000, data: '2026-11-10' }),
      l({ valor: 300000, data: '2026-11-11', categoria: 'mao_de_obra' }),
      l({ tipo: 'entrada', valor: 9999999, data: '2026-12-10' }), // mês atual não entra
    ]
    const m = margemDeContribuicao(lista, HOJE)
    expect(m).toMatchObject({ ok: true, entradas: 4000000, variaveis: 600000, meses: ['2026-11', '2026-10', '2026-09'] })
    // 1.000,00 de custos fixos ÷ 85% = 1.176,47 (para cima)
    expect(pontoDeEquilibrio(100000, m)).toBe(117648)
    expect(sugerirMeta(pontoDeEquilibrio(100000, m))).toBe(200000)
    expect(pontoDeEquilibrio(0, m)).toBeNull()
  })

  it('sem mês completo com entradas, não mostra', () => {
    expect(margemDeContribuicao([l({ tipo: 'entrada', valor: 5000, data: '2026-12-02' })], HOJE)).toEqual({ ok: false, motivo: 'sem_dados' })
    expect(margemDeContribuicao([l({ valor: 5000, data: '2026-11-02', categoria: 'material' })], HOJE)).toEqual({ ok: false, motivo: 'sem_dados' })
    expect(pontoDeEquilibrio(100000, { ok: false, motivo: 'sem_dados' })).toBeNull()
    expect(sugerirMeta(null)).toBeNull()
  })

  it('variáveis maiores que as entradas: não divide', () => {
    const lista = [l({ tipo: 'entrada', valor: 100000, data: '2026-11-02' }), l({ valor: 150000, data: '2026-11-03', categoria: 'material' })]
    expect(margemDeContribuicao(lista, HOJE)).toEqual({ ok: false, motivo: 'variaveis_maiores' })
  })
})

describe('resultado do mês', () => {
  it('compara com o mesmo período do mês anterior, nunca com o mês inteiro', () => {
    const lista = [
      l({ tipo: 'entrada', valor: 500000, data: '2026-12-05' }),
      l({ valor: 100000, data: '2026-12-06', categoria: 'material' }),
      l({ valor: 200000, data: '2026-12-07', categoria: 'retirada' }), // retirada fica fora do lucro
      l({ tipo: 'entrada', valor: 300000, data: '2026-11-20' }),
      l({ tipo: 'entrada', valor: 999900, data: '2026-11-21' }), // depois do mesmo dia: fora
      l({ valor: 900000, data: '2026-12-28', previsto: true }),
    ]
    const r = resultadoDoMes(lista, HOJE)
    expect(r.atual).toEqual({ entradas: 500000, saidas: 100000, lucro: 400000, margem: 0.8 })
    expect(r.anterior).toMatchObject({ entradas: 300000, saidas: 0, lucro: 300000 })
    expect(r.ateAnterior).toBe('2026-11-20')
    const marco = resultadoDoMes([l({ tipo: 'entrada', valor: 1000, data: '2027-02-28' })], '2027-03-31')
    expect(marco.ateAnterior).toBe('2027-02-28')
    expect(marco.anterior.entradas).toBe(1000)
  })

  it('últimos meses: só meses com dados, o atual marcado como parcial', () => {
    const lista = [l({ tipo: 'entrada', valor: 1000, data: '2026-10-03' }), l({ valor: 400, data: '2026-12-03' })]
    expect(ultimosMeses(lista, HOJE)).toEqual([
      { mes: '2026-10', entradas: 1000, saidas: 0, parcial: false },
      { mes: '2026-11', entradas: 0, saidas: 0, parcial: false },
      { mes: '2026-12', entradas: 0, saidas: 400, parcial: true },
    ])
    expect(ultimosMeses([l({ tipo: 'entrada', valor: 1, data: '2025-01-01' })], HOJE)).toHaveLength(6)
    expect(ultimosMeses([], HOJE)).toEqual([])
  })

  it('agrupa por categoria e mostra o material como parte das entradas', () => {
    const lista = [
      l({ tipo: 'entrada', valor: 200000, data: '2026-12-05', categoria: 'sinal' }),
      l({ valor: 60000, data: '2026-12-06', categoria: 'material' }),
      l({ valor: 20000, data: '2026-12-07', categoria: 'material' }),
      l({ valor: 20000, data: '2026-12-08', categoria: 'retirada' }),
    ]
    expect(porCategoria(lista, '2026-12', 'saida', HOJE)[0]).toEqual({ categoria: 'material', total: 80000, parte: 0.8 })
    expect(materialSobreEntradas(lista, '2026-12', HOJE)).toBe(0.4)
    expect(materialSobreEntradas([], '2026-12', HOJE)).toBeNull()
  })

  it('mostra quanto cada pessoa lançou e retirou', () => {
    const lista = [
      l({ tipo: 'entrada', valor: 200000, data: '2026-12-05', socioId: 'a' }),
      l({ valor: 60000, data: '2026-12-06', categoria: 'material', socioId: 'b' }),
      l({ valor: 20000, data: '2026-12-08', categoria: 'retirada', socioId: 'b' }),
    ]
    const socios = [{ id: 'a', nome: 'Paulo' }, { id: 'b', nome: 'Lucas' }]
    const [a, b] = porSocio(lista, socios, '2026-12', HOJE)
    expect(a).toMatchObject({ entradas: 200000, saidas: 0, retiradas: 0, quantidade: 1 })
    expect(b).toMatchObject({ entradas: 0, saidas: 60000, retiradas: 20000, quantidade: 2 })
  })
})

describe('fôlego', () => {
  it('caixa ÷ contas fixas do mês; sem contas fixas, some', () => {
    expect(folego(500000, 250000)).toBe(2)
    expect(folego(-100, 250000)).toBe(0)
    expect(folego(500000, 0)).toBeNull()
  })
})
