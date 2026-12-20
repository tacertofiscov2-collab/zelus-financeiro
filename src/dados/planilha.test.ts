import { describe, expect, it } from 'vitest'
import { gerarPlanilha } from './planilha'
import type { Lancamento } from './tipos'

const base: Lancamento = {
  id: 'l1', tipo: 'entrada', valor: 700000, categoria: 'sinal', descricao: 'Sinal da cozinha', data: '2026-12-05',
  previsto: false, socioId: 'a', origem: 'manual', criadoEm: '2026-12-05T10:00:00Z', clienteId: 'c1',
}

describe('planilha', () => {
  it('tem a coluna Cliente (vazia quando é da marcenaria)', () => {
    const csv = gerarPlanilha(
      [base, { ...base, id: 'l2', tipo: 'saida', valor: 9000, categoria: 'material', descricao: 'Cola', clienteId: null, data: '2026-12-06' }],
      [{ id: 'a', nome: 'Paulo' }], '2026-12-20', [{ id: 'c1', nome: 'Ana', socioId: 'a', criadoEm: '2026-12-01T10:00:00Z', concluidoEm: null }],
    )
    const [cabecalho, linha1, linha2] = csv.replace('\ufeff', '').split('\r\n')
    expect(cabecalho).toBe('Data;Tipo;Valor;Categoria;Descrição;Cliente;Situação;Lançado por')
    expect(linha1).toBe('05/12/2026;Entrada;7000;Sinal de cliente;Sinal da cozinha;Ana;Feito;Paulo')
    expect(linha2).toBe('06/12/2026;Saída;-90;Material;Cola;;Feito;Paulo')
  })
})
