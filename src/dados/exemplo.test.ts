import { describe, expect, it } from 'vitest'
import { gerarExemplo, SOCIOS_EXEMPLO } from './exemplo'
import { caixaHoje, ehFuncionario, nomeFuncionario, ocorrenciasParaGerar, ocorrenciasPendentes, projetar } from './contas'

describe('empresa de exemplo', () => {
  for (const hoje of ['2026-12-20', '2027-01-02', '2027-02-28', '2028-03-31']) {
    it(`fica coerente com hoje = ${hoje}`, () => {
      const { lancamentos, socios, empresa, contasFixas, registros, clientes } = gerarExemplo(hoje)
      expect(socios).toEqual(SOCIOS_EXEMPLO)
      expect(socios.map((s) => s.nome)).toEqual(['Paulo', 'Lucas'])
      expect(lancamentos.length).toBeGreaterThan(40)
      expect(lancamentos.every((l) => l.valor > 0 && Number.isInteger(l.valor) && /^\d{4}-\d{2}-\d{2}$/.test(l.data))).toBe(true)
      expect(lancamentos.some((l) => !l.previsto && l.data > hoje)).toBe(false)
      expect(lancamentos.some((l) => l.previsto && l.data < hoje)).toBe(true) // um atrasado
      expect(new Set(lancamentos.map((l) => l.socioId)).size).toBe(2)
      expect(new Set(lancamentos.map((l) => l.id)).size).toBe(lancamentos.length)
      expect(caixaHoje(lancamentos, empresa.saldoInicial, hoje)).toBeGreaterThan(0)
      expect(projetar(lancamentos, contasFixas, registros, empresa.saldoInicial, hoje, 30).itens.length).toBeGreaterThan(0)

      // Contas fixas: nada vencido fica sem lançar, e cada registro aponta para um lançamento do mesmo mês.
      expect(contasFixas.map((c) => c.nome)).toEqual(['Salário Fernando', 'Salário Túlio', 'Aluguel do galpão', 'Luz', 'Internet', 'Contador'])
      expect(ocorrenciasParaGerar(contasFixas, registros, hoje)).toEqual([])
      expect(new Set(registros.map((r) => `${r.fixaId}|${r.mes}`)).size).toBe(registros.length)
      for (const r of registros) {
        const l = lancamentos.find((x) => x.id === r.lancamentoId)
        expect(l).toMatchObject({ fixaId: r.fixaId, fixaMes: r.mes })
      }
      // Clientes: os lançamentos que citam o serviço têm o cliente; o resto é da marcenaria. Os do primeiro mês, concluídos.
      expect(clientes.map((c) => c.nome).sort()).toEqual(['Ana', 'Carla', 'Juliana', 'Marcos', 'Pedro', 'Sérgio'])
      expect(clientes.filter((c) => c.concluidoEm).map((c) => c.nome).sort()).toEqual(['Ana', 'Pedro'])
      expect(clientes.every((c) => c.criadoEm <= new Date(`${hoje}T23:59:59`).toISOString())).toBe(true)
      for (const l of lancamentos) {
        const c = clientes.find((x) => x.id === l.clienteId)
        if (c) expect(l.descricao).toContain(c.nome)
        else expect(l.clienteId ?? null).toBeNull()
      }
      expect(lancamentos.filter((l) => l.clienteId).length).toBe(14)
      // Meta: do primeiro dia do exemplo até o fim do mês que vem. Funcionários: Fernando e Túlio.
      expect(empresa.meta?.inicio).toBe(empresa.saldoInicial?.data)
      expect(empresa.meta!.fim > hoje).toBe(true)
      expect(contasFixas.filter(ehFuncionario).map(nomeFuncionario)).toEqual(['Fernando', 'Túlio'])
      // Só a luz deste mês fica pendente (a pagar ou atrasada).
      const pendentes = ocorrenciasPendentes(contasFixas, registros, hoje, hoje.slice(0, 7) + '-31')
      expect(pendentes.filter((o) => o.data <= hoje).every((o) => o.conta.valorVaria)).toBe(true)
    })
  }
})
