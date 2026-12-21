import { expect, it } from 'vitest'
import { caixaHoje, projetar, resultadoDoMes, situacaoMeta, porCliente, ocorrenciasParaGerar } from './contas'
import type { ContaFixa, Lancamento, RegistroFixa } from './tipos'

const datas = ['2027-12-29', '2027-12-30', '2027-12-31', '2028-01-01', '2028-01-31',
  '2028-02-01', '2028-02-28', '2028-02-29', '2028-03-01', '2028-03-31', '2028-04-30']
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)
const dia = 86400000

it('500 empresas, semente 20280229, calendário UTC e livro em centavos', () => {
  let estado = 20280229
  function sorteio(n: number) {
    estado = (Math.imul(1664525, estado) + 1013904223) >>> 0
    return Math.floor(estado / 2 ** 32 * n)
  }
  for (let caso = 0; caso < 500; caso++) {
    const hoje = datas[caso % datas.length]
    const data = (dias: number) => iso(Date.parse(hoje) + dias * dia)
    const saldo = { valor: sorteio(200000) - 100000, data: data(-sorteio(45)) }
    const meta = { inicio: data(-40), fim: '2028-05-31', valor: sorteio(2500000) + 1 }
    const clientes = Array.from({ length: 4 }, (_, i) => ({ id: String(i), nome: 'Cliente ' + i,
      socioId: 'p', criadoEm: hoje, concluidoEm: i === 0 ? hoje : null }))
    const lista: Lancamento[] = Array.from({ length: 90 }, (_, i) => {
      const entrada = sorteio(2) === 1
      return { id: 'l' + i, valor: 1 + sorteio(100000), tipo: entrada ? 'entrada' : 'saida',
        categoria: sorteio(5) ? null : entrada ? 'aporte' : 'retirada', descricao: '',
        data: i < 5 ? data([0, -1, 1, 30, 31][i]) : data(sorteio(110) - 70),
        clienteId: clientes[sorteio(6)]?.id ?? null, previsto: !sorteio(3),
        socioId: sorteio(2) ? 'p' : 'l', origem: 'manual', criadoEm: hoje }
    })
    const fixas: ContaFixa[] = Array.from({ length: 6 }, (_, i) => ({
      id: 'f' + i, nome: 'Conta ' + i, socioId: 'p', criadoEm: hoje, valor: 1 + sorteio(200000),
      dia: [29, 30, 31, 1, 15, 28][i], inicio: data(-40).slice(0, 7), fim: i === 0 ? data(-32).slice(0, 7) : null,
      categoria: i < 2 ? 'funcionarios' : null, lancarSozinho: i < 2, valorVaria: false,
    }))
    const registros: RegistroFixa[] = []
    const chaves: string[] = []
    let caixa = saldo.valor, entra = 0, sai = 0, entradas = 0, saidas = 0, entrou = 0
    let totalE = 0, totalS = 0, semE = 0, semS = 0
    // Percorre cada dia civil. Amanhã em outro mês indica o último dia.
    for (let j = -72; j <= 30; j++) {
      const atual = data(j), mes = atual.slice(0, 7)
      for (const c of fixas) {
        if (mes < c.inicio || (c.fim && mes > c.fim)) continue
        const d = Number(atual.slice(-2))
        if (d !== c.dia && !(d < c.dia && !data(j + 1).startsWith(mes))) continue
        if (sorteio(2)) {
          const paga = sorteio(2)
          registros.push({ fixaId: c.id, mes, situacao: paga ? 'lancada' : 'pulada',
            lancamentoId: paga ? c.id + mes : null, socioId: 'p' })
        } else {
          chaves.push(c.id + mes)
          sai += c.valor
        }
      }
    }
    for (const l of lista) {
      const e = l.tipo === 'entrada', v = l.valor
      if (l.previsto || l.data > hoje) {
        if (l.data <= data(30)) {
          if (e) entra += v
          else sai += v
        }
        continue
      }
      if (l.data >= saldo.data) caixa += e ? v : -v
      if (l.categoria === 'aporte' || l.categoria === 'retirada') continue
      if (e) totalE += v
      else totalS += v
      if (!l.clienteId) {
        if (e) semE += v
        else semS += v
      }
      if (e && l.data >= meta.inicio) entrou += v
      if (!l.data.startsWith(hoje.slice(0, 7))) continue
      if (e) entradas += v
      else saidas += v
    }
    expect(caixaHoje(lista, saldo, hoje)).toBe(caixa)
    expect(resultadoDoMes(lista, hoje).atual).toMatchObject({ entradas, saidas, lucro: entradas - saidas })
    const p = projetar(lista, fixas, registros, saldo, hoje, 30)
    expect(p).toMatchObject({ entra, sai, saldoFinal: caixa + entra - sai })
    expect(p.itens.flatMap(i => i.ocorrencia ? [i.ocorrencia.conta.id + i.ocorrencia.mes] : []).sort()).toEqual(chaves.sort())
    expect(ocorrenciasParaGerar(fixas, registros, hoje).some(o => o.conta.id === 'f0' && o.mes === hoje.slice(0, 7))).toBe(false)
    const m = situacaoMeta(lista, meta, hoje)
    expect(m).toMatchObject({ entrou, falta: Math.max(0, meta.valor - entrou), batida: entrou >= meta.valor })
    const meses = 6 - Number(hoje.slice(5, 7)) + (hoje.startsWith('2027') ? 12 : 0)
    expect((m.porMes ?? 0) * meses).toBeGreaterThanOrEqual(m.falta)
    for (const cliente of porCliente(lista, clientes, hoje)) {
      semE += cliente.entrou
      semS += cliente.gastou
    }
    expect([semE, semS]).toEqual([totalE, totalS])
  }
}, 60000)
