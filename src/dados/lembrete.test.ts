import { expect, it } from 'vitest'
import { textoLembrete } from '../../supabase/functions/enviar-lembretes/texto'

it.each([
  [1, 1, '1 conta vence até amanhã: R$ 0,01'],
  [2, 125000, '2 contas vencem até amanhã: R$ 1.250,00'],
  [3, 99999, '3 contas vencem até amanhã: R$ 999,99'],
])('encaminha para a lista com %i vencimentos e %i centavos', (quantidade, centavos, texto) => {
  const notificacao = textoLembrete(quantidade, centavos)
  expect(notificacao.texto.replace(/\u00a0/g, ' ')).toBe(texto)
  expect(notificacao.rota).toBe('/empresa/proximos')
})

it('sem vencimentos, convida a lançar e abre o teclado', () => {
  expect(textoLembrete(0, 0)).toEqual({ texto: 'Lançou tudo de hoje?', rota: '/' })
})
