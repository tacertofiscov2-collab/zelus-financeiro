import { describe, expect, it } from 'vitest'
import { fimDoMes, hoje, inicioDoMes, mesesAte, somarMeses } from './datas'
import {
  caixa, contasAPagar, gastosPorCategoria, gerarParcelas, grupoVencimento, parcelaAtrasada,
  previsao, progressoMeta, resumoObra, resumoPeriodo, resumoSocios,
} from './dinheiro'
import type { Base, Lancamento, Membro, Meta, Obra, Parcela } from './tipos'

const obra = (o: Partial<Obra> = {}): Obra => ({
  id: 'o1', titulo: 'Cozinha', cliente_nome: null, cliente_telefone: null, valor_total_centavos: null,
  custo_previsto_centavos: null, status: 'andamento', entrega_prevista: null, obs: null, criado_por: null, created_at: '', ...o,
})
const parcela = (p: Partial<Parcela>): Parcela => ({
  id: Math.random().toString(), obra_id: 'o1', numero: 1, rotulo: 'Parcela 1', valor_centavos: 0, vencimento: null, recebida_em: null, forma: null, ...p,
})
const lanc = (l: Partial<Lancamento>): Lancamento => ({
  id: Math.random().toString(), tipo: 'gasto', valor_centavos: 0, data: '2026-12-10', categoria_id: null, obra_id: null, membro_id: null,
  pago_por: 'empresa', pago_por_membro_id: null, status: 'pago', vencimento: null, descricao: null, comprovante_path: null,
  criado_por: null, created_at: '', ...l,
})
const base = (b: Partial<Base>): Base => ({ saldoInicial: 0, obras: [], parcelas: [], lancamentos: [], ...b })

describe('datas', () => {
  it('hoje usa o fuso de São Paulo', () => {
    expect(hoje(new Date('2026-12-19T02:00:00Z'))).toBe('2026-12-18')
  })
  it('somarMeses ajusta para o fim do mês', () => {
    expect(somarMeses('2026-01-31', 1)).toBe('2026-02-28')
    expect(somarMeses('2026-01-31', 2, 31)).toBe('2026-03-31')
    expect(somarMeses('2026-11-15', 2)).toBe('2027-01-15')
  })
  it('início, fim e meses até', () => {
    expect(inicioDoMes('2026-02-14')).toBe('2026-02-01')
    expect(fimDoMes('2028-02-10')).toBe('2028-02-29')
    expect(mesesAte('2026-12-18', '2026-12-31')).toBe(1)
    expect(mesesAte('2026-10-01', '2026-12-31')).toBe(3)
  })
})

describe('caixa', () => {
  it('gasto do bolso do sócio não sai do caixa', () => {
    const b = base({
      saldoInicial: 100_000,
      parcelas: [parcela({ valor_centavos: 50_000, recebida_em: '2026-12-01' }), parcela({ valor_centavos: 30_000 })],
      lancamentos: [
        lanc({ tipo: 'gasto', valor_centavos: 20_000 }),
        lanc({ tipo: 'gasto', valor_centavos: 9_000, pago_por: 'socio', pago_por_membro_id: 'm1' }),
        lanc({ tipo: 'gasto', valor_centavos: 5_000, status: 'a_pagar' }),
        lanc({ tipo: 'entrada', valor_centavos: 7_000 }),
        lanc({ tipo: 'aporte', valor_centavos: 10_000, membro_id: 'm1' }),
        lanc({ tipo: 'retirada', valor_centavos: 15_000, membro_id: 'm2' }),
        lanc({ tipo: 'reembolso', valor_centavos: 9_000, membro_id: 'm1' }),
      ],
    })
    // 100000 + 50000 + 7000 + 10000 − 20000 − 15000 − 9000
    expect(caixa(b)).toBe(123_000)
  })
  it('obra cancelada sai dos totais', () => {
    const b = base({
      obras: [obra({ id: 'x', status: 'cancelada' })],
      parcelas: [parcela({ obra_id: 'x', valor_centavos: 40_000, recebida_em: '2026-12-01' })],
      lancamentos: [lanc({ obra_id: 'x', valor_centavos: 10_000 })],
    })
    expect(caixa(b)).toBe(0)
    expect(resumoPeriodo(b, '2026-12-01', '2026-12-31')).toEqual({ entrou: 0, saiu: 0, sobrou: 0 })
  })
})

describe('a receber, a pagar e previsão', () => {
  it('parcela sem vencimento nunca atrasa', () => {
    expect(parcelaAtrasada(parcela({ vencimento: null }), '2026-12-18')).toBe(false)
    expect(parcelaAtrasada(parcela({ vencimento: '2026-12-17' }), '2026-12-18')).toBe(true)
    expect(parcelaAtrasada(parcela({ vencimento: '2026-12-17', recebida_em: '2026-12-17' }), '2026-12-18')).toBe(false)
  })
  it('previsão de 30 dias inclui atrasados e ignora sem data', () => {
    const b = base({
      saldoInicial: 10_000,
      parcelas: [
        parcela({ valor_centavos: 5_000, vencimento: '2026-12-01' }),
        parcela({ valor_centavos: 7_000, vencimento: '2027-01-10' }),
        parcela({ valor_centavos: 9_000, vencimento: '2027-03-01' }),
        parcela({ valor_centavos: 1_000, vencimento: null }),
      ],
      lancamentos: [lanc({ valor_centavos: 2_000, status: 'a_pagar', vencimento: '2026-12-20' })],
    })
    expect(contasAPagar(b)).toHaveLength(1)
    expect(previsao(b, '2026-12-18')).toBe(10_000 + 5_000 + 7_000 - 2_000)
  })
  it('grupos de vencimento', () => {
    expect(grupoVencimento(null, '2026-12-18')).toBe('sem_data')
    expect(grupoVencimento('2026-12-10', '2026-12-18')).toBe('atrasadas')
    expect(grupoVencimento('2026-12-25', '2026-12-18')).toBe('semana')
    expect(grupoVencimento('2027-01-10', '2026-12-18')).toBe('mes')
    expect(grupoVencimento('2027-02-10', '2026-12-18')).toBe('depois')
  })
})

describe('período', () => {
  it('retirada, aporte e reembolso não contam como gasto', () => {
    const b = base({
      parcelas: [parcela({ valor_centavos: 60_000, recebida_em: '2026-12-05' }), parcela({ valor_centavos: 1, recebida_em: '2026-11-30' })],
      lancamentos: [
        lanc({ valor_centavos: 10_000, categoria_id: 'mdf' }),
        lanc({ valor_centavos: 4_000, pago_por: 'socio', pago_por_membro_id: 'm1', categoria_id: 'mdf' }),
        lanc({ valor_centavos: 3_000, categoria_id: 'ferragens' }),
        lanc({ tipo: 'retirada', valor_centavos: 20_000, membro_id: 'm1' }),
        lanc({ tipo: 'aporte', valor_centavos: 5_000, membro_id: 'm1' }),
      ],
    })
    expect(resumoPeriodo(b, '2026-12-01', '2026-12-31')).toEqual({ entrou: 60_000, saiu: 17_000, sobrou: 43_000 })
    expect(gastosPorCategoria(b, '2026-12-01', '2026-12-31')).toEqual([
      { categoria_id: 'mdf', total: 14_000 },
      { categoria_id: 'ferragens', total: 3_000 },
    ])
  })
})

describe('obra', () => {
  it('lucro, margem, falta receber e oficina bancando', () => {
    const o = obra({ valor_total_centavos: 2_000_000, custo_previsto_centavos: 900_000 })
    const b = base({
      obras: [o],
      parcelas: [parcela({ valor_centavos: 600_000, recebida_em: '2026-12-01' }), parcela({ valor_centavos: 1_400_000 })],
      lancamentos: [
        lanc({ obra_id: 'o1', valor_centavos: 935_000 }),
        lanc({ obra_id: 'o1', valor_centavos: 50_000, status: 'a_pagar' }),
      ],
    })
    const r = resumoObra(o, b)
    expect(r.recebido).toBe(600_000)
    expect(r.gasto).toBe(985_000)
    expect(r.bancando).toBe(335_000)
    expect(r.faltaReceber).toBe(1_400_000)
    expect(r.lucro).toBe(1_015_000)
    expect(r.margem).toBeCloseTo(0.5075)
    expect(r.previstoMenosRealizado).toBe(-85_000)
  })
  it('sem valor fechado: lucro e margem ficam vazios', () => {
    const o = obra()
    const r = resumoObra(o, base({ obras: [o], lancamentos: [lanc({ obra_id: 'o1', valor_centavos: 1_000 })] }))
    expect(r.lucro).toBeNull()
    expect(r.margem).toBeNull()
    expect(r.faltaReceber).toBeNull()
    expect(r.gasto).toBe(1_000)
  })
})

describe('sócios', () => {
  const m1: Membro = { id: 'm1', empresa_id: 'e', user_id: 'u1', nome: 'A', participacao_pct: 50 }
  const m2: Membro = { id: 'm2', empresa_id: 'e', user_id: 'u2', nome: 'B', participacao_pct: 50 }
  const b = base({
    lancamentos: [
      lanc({ tipo: 'retirada', valor_centavos: 30_000, membro_id: 'm1' }),
      lanc({ tipo: 'retirada', valor_centavos: 10_000, membro_id: 'm2' }),
      lanc({ valor_centavos: 8_000, pago_por: 'socio', pago_por_membro_id: 'm2' }),
      lanc({ valor_centavos: 2_000, pago_por: 'socio', pago_por_membro_id: 'm2', data: '2026-11-10' }),
      lanc({ tipo: 'reembolso', valor_centavos: 3_000, membro_id: 'm2' }),
    ],
  })
  it('com divisão: mostra a diferença das retiradas', () => {
    const [a, bb] = resumoSocios([m1, m2], b, '2026-12-01', '2026-12-31')
    expect(a.retirou).toBe(30_000)
    expect(a.retiradaJusta).toBe(20_000)
    expect(a.diferenca).toBe(10_000)
    expect(bb.diferenca).toBe(-10_000)
    expect(bb.pagouDoBolso).toBe(8_000)
    expect(bb.aReembolsar).toBe(7_000) // 8000 + 2000 (nov) − 3000
  })
  it('sem divisão: não calcula retirada justa', () => {
    const [a] = resumoSocios([{ ...m1, participacao_pct: null }, m2], b, '2026-12-01', '2026-12-31')
    expect(a.retiradaJusta).toBeNull()
    expect(a.diferenca).toBeNull()
  })
})

describe('metas', () => {
  const meta = (m: Partial<Meta>): Meta => ({ id: 'mt', tipo: 'faturamento', titulo: null, valor_alvo_centavos: 0, inicio: '2026-12-01', fim: '2026-12-31', ativa: true, ...m })
  const b = base({ parcelas: [parcela({ valor_centavos: 100_000, recebida_em: '2026-12-05' })], lancamentos: [lanc({ valor_centavos: 40_000 })] })

  it('faturamento com projeção no ritmo', () => {
    const r = progressoMeta(meta({ valor_alvo_centavos: 200_000 }), b, '2026-12-10')
    expect(r.progresso).toBe(100_000)
    expect(r.falta).toBe(100_000)
    expect(r.porMes).toBe(100_000)
    expect(r.projetado).toBe(310_000) // 100000/10 × 31
    expect(r.situacao).toBe('no_ritmo')
  })
  it('lucro abaixo do ritmo', () => {
    const r = progressoMeta(meta({ tipo: 'lucro', valor_alvo_centavos: 500_000 }), b, '2026-12-10')
    expect(r.progresso).toBe(60_000)
    expect(r.situacao).toBe('abaixo')
  })
  it('menos de 7 dias: sem projeção', () => {
    const r = progressoMeta(meta({ valor_alvo_centavos: 200_000 }), b, '2026-12-05')
    expect(r.projetado).toBeNull()
    expect(r.situacao).toBeNull()
  })
  it('caixa: concluída quando passa do alvo; por mês divide pelos meses restantes', () => {
    expect(progressoMeta(meta({ tipo: 'caixa', valor_alvo_centavos: 50_000 }), b, '2026-12-10').concluida).toBe(true)
    const r = progressoMeta(meta({ tipo: 'caixa', valor_alvo_centavos: 360_001, fim: '2027-02-28' }), b, '2026-12-10')
    expect(r.projetado).toBeNull()
    expect(r.porMes).toBe(100_001) // ceil(300001 / 3)
  })
  it('vencida depois do fim', () => {
    expect(progressoMeta(meta({ valor_alvo_centavos: 1 }), b, '2027-01-02').vencida).toBe(true)
  })
})

describe('gerarParcelas', () => {
  it('sinal em % + 3 parcelas com soma exata', () => {
    const ps = gerarParcelas({ total: 2_000_000, sinal: { tipo: 'pct', valor: 30 }, dataSinal: '2026-12-18', parcelas: 3, primeiroVencimento: '2027-01-31' })
    expect(ps.map((p) => p.valor_centavos)).toEqual([600_000, 466_666, 466_666, 466_668])
    expect(ps.reduce((t, p) => t + p.valor_centavos, 0)).toBe(2_000_000)
    expect(ps.map((p) => p.vencimento)).toEqual(['2026-12-18', '2027-01-31', '2027-02-28', '2027-03-31'])
    expect(ps[0].rotulo).toBe('Sinal')
  })
  it('sem sinal e sem datas', () => {
    const ps = gerarParcelas({ total: 1_000, parcelas: 3 })
    expect(ps.map((p) => p.valor_centavos)).toEqual([333, 333, 334])
    expect(ps.every((p) => p.vencimento === null)).toBe(true)
  })
  it('sinal em R$ que cobre tudo gera só o sinal', () => {
    expect(gerarParcelas({ total: 5_000, sinal: { tipo: 'valor', valor: 9_000 }, parcelas: 2 })).toHaveLength(1)
  })
})
