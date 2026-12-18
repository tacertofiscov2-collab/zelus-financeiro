import { describe, expect, it } from 'vitest'
import { formatarData, formatarMoeda, formatarNumero } from './formatar'

// Intl usa espaço não separável entre "R$" e o número; normalizamos para comparar.
const semEspacoEspecial = (texto: string) => texto.replace(/\u00a0/g, ' ')

describe('formatar', () => {
  it('formata moeda em real', () => {
    expect(semEspacoEspecial(formatarMoeda(1234.5))).toBe('R$ 1.234,50')
  })

  it('formata zero como moeda', () => {
    expect(semEspacoEspecial(formatarMoeda(0))).toBe('R$ 0,00')
  })

  it('formata número com ponto de milhar', () => {
    expect(formatarNumero(1234567)).toBe('1.234.567')
  })

  it('formata data no padrão dd/mm/aaaa', () => {
    expect(formatarData('2026-12-16T15:00:00Z')).toBe('16/12/2026')
  })

  it('devolve vazio para data inválida', () => {
    expect(formatarData('não é data')).toBe('')
  })
})
