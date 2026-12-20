import { describe, expect, it } from 'vitest'
import { lerExtrato, marcarRepetidos } from './extrato'
import type { Lancamento } from './tipos'

const HOJE = '2026-12-20'

describe('extrato colado (uma linha por lançamento)', () => {
  const texto = `
    Extrato de 01/12/2026 a 19/12/2026
    15/12 PIX RECEBIDO JOAO SILVA 4.500,00
    16/12/2026 Compra no débito - Leo Madeiras -1.480,90
    17/12 PAGAMENTO BOLETO ENEL R$ 389,12
    17/12 TRANSFERENCIA - POSTO SHELL 150,00 D
    SALDO DO DIA 2.480,00
  `
  const itens = lerExtrato(texto, HOJE)

  it('acha data, valor e tipo', () => {
    expect(itens).toHaveLength(4)
    const pix = itens.find((i) => i.valor === 450000)!
    expect(pix).toMatchObject({ data: '2026-12-15', tipo: 'entrada', descricao: 'Pix Recebido Joao Silva' })
    const leo = itens.find((i) => i.valor === 148090)!
    expect(leo).toMatchObject({ tipo: 'saida', categoria: 'material' })
    expect(leo.descricao).toBe('Compra no débito - Leo Madeiras')
  })

  it('usa palavras e D/C quando não há sinal', () => {
    expect(itens.find((i) => i.valor === 38912)).toMatchObject({ tipo: 'saida', categoria: 'galpao' })
    expect(itens.find((i) => i.valor === 15000)).toMatchObject({ tipo: 'saida', categoria: 'transporte' })
  })

  it('ignora linhas de saldo e hífen solto não vira sinal', () => {
    expect(itens.some((i) => i.valor === 248000)).toBe(false)
  })
})

describe('extrato colado do app (data numa linha, itens embaixo)', () => {
  const texto = `15 DEZ
Transferência recebida
Maria Souza
R$ 2.000,00
Compra no débito
GMAD MADEIRAS
R$ 640,00
18 de dezembro
Pix enviado
Ajudante Carlos
R$ 200,00`
  it('junta as linhas de cada item', () => {
    const itens = lerExtrato(texto, HOJE)
    expect(itens).toHaveLength(3)
    expect(itens.find((i) => i.valor === 200000)).toMatchObject({ data: '2026-12-15', tipo: 'entrada' })
    expect(itens.find((i) => i.valor === 64000)).toMatchObject({ data: '2026-12-15', tipo: 'saida', categoria: 'material' })
    expect(itens.find((i) => i.valor === 20000)).toMatchObject({ data: '2026-12-18', tipo: 'saida', categoria: 'mao_de_obra' })
  })
})

describe('arquivos', () => {
  it('lê CSV do Nubank (ponto decimal, vírgula separando)', () => {
    const csv = 'Data,Valor,Identificador,Descrição\n10/12/2026,-89.90,abc-123,Compra no débito - Posto Ipiranga\n11/12/2026,1500.00,def-456,Transferência recebida pelo Pix - CLIENTE'
    const itens = lerExtrato(csv, HOJE)
    expect(itens).toHaveLength(2)
    expect(itens.find((i) => i.valor === 8990)).toMatchObject({ tipo: 'saida', data: '2026-12-10', categoria: 'transporte' })
    expect(itens.find((i) => i.valor === 150000)?.tipo).toBe('entrada')
  })

  it('lê CSV com ponto e vírgula e valor brasileiro', () => {
    const csv = 'Data Lançamento;Histórico;Descrição;Valor;Saldo\n12/12/2026;Pix enviado;Ferragens Silva;-1.234,56;9.000,00'
    expect(lerExtrato(csv, HOJE)[0]).toMatchObject({ valor: 123456, tipo: 'saida', categoria: 'ferragens' })
  })

  it('lê OFX', () => {
    const ofx = '<OFX><STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261205120000<TRNAMT>-320.00<MEMO>COPEL ENERGIA</STMTTRN><STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261206<TRNAMT>5000.00<MEMO>SINAL COZINHA ANA</STMTTRN></OFX>'
    const itens = lerExtrato(ofx, HOJE)
    expect(itens).toEqual([
      { data: '2026-12-06', descricao: 'Sinal Cozinha Ana', valor: 500000, tipo: 'entrada', categoria: 'sinal' },
      { data: '2026-12-05', descricao: 'Copel Energia', valor: 32000, tipo: 'saida', categoria: 'galpao' },
    ])
  })
})

describe('datas sem ano e repetidos', () => {
  it('data sem ano que cairia no futuro é do ano passado', () => {
    expect(lerExtrato('28/12 Compra 10,00', '2027-01-05')[0].data).toBe('2026-12-28')
  })

  it('marca o que já foi lançado', () => {
    const existente = { id: 'x', tipo: 'saida', valor: 1000, data: '2026-12-10' } as Lancamento
    const itens = marcarRepetidos(lerExtrato('10/12 Compra 10,00\n10/12 Compra 10,00', HOJE), [existente])
    expect(itens.map((i) => i.repetido)).toEqual([true, false])
  })
})
