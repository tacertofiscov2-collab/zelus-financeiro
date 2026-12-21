// A soma vem do banco em centavos. Formate apenas ao montar a notificação.
export function textoLembrete(quantidade: number, centavos: number) {
  if (!quantidade) return { texto: 'Lançou tudo de hoje?', rota: '/' }
  const valor = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(centavos / 100)
  const prazo = quantidade === 1 ? '1 conta vence até amanhã' : `${quantidade} contas vencem até amanhã`
  return { texto: `${prazo}: ${valor}`, rota: '/empresa/proximos' }
}
