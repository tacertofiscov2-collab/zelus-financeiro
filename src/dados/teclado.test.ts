import { describe, expect, it } from 'vitest'
import { centavosDe, deCentavos, exibirNumero, teclar, type Tecla } from './teclado'

const digitar = (teclas: Tecla[], inicio = '') => teclas.reduce(teclar, inicio)

describe('teclado de valor', () => {
  it('digita reais e centavos', () => {
    expect(digitar(['4', '8', '0'])).toBe('480')
    expect(centavosDe(digitar(['4', '8', '0', ',', '5']))).toBe(48050)
    expect(digitar(['1', ',', '2', '3', '4'])).toBe('1,23')
    expect(centavosDe('')).toBe(0)
  })

  it('não aceita zero à esquerda nem duas vírgulas', () => {
    expect(digitar(['0', '0', '7'])).toBe('7')
    expect(digitar([',', '5', ','])).toBe('0,5')
  })

  it('000 multiplica por mil, mas não depois da vírgula nem no começo', () => {
    expect(digitar(['1', '5', '000'])).toBe('15000')
    expect(digitar(['000'])).toBe('')
    expect(digitar(['1', ',', '000'])).toBe('1,')
  })

  it('apaga e limpa', () => {
    expect(digitar(['4', '8', 'apagar'])).toBe('4')
    expect(digitar(['4', '8', 'limpar'])).toBe('')
    expect(digitar(['apagar'])).toBe('')
  })

  it('mostra com ponto de milhar', () => {
    expect(exibirNumero('1480,5')).toBe('1.480,5')
    expect(exibirNumero('')).toBe('0')
    expect(deCentavos(150000)).toBe('1500')
    expect(deCentavos(150005)).toBe('1500,05')
  })

  it('limita o tamanho', () => {
    expect(digitar(Array(12).fill('9') as Tecla[]).length).toBe(9)
    expect(digitar(['9', '9', '9', '9', '9', '9', '9', '000'])).toBe('9999999')
  })
})
