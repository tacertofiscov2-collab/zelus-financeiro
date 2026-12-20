import type { Cliente, Lancamento, Socio } from './tipos'
import { nomeCategoria } from './categorias'
import { pendente } from './contas'

// Planilha (CSV com ponto e vírgula) que abre direto no Excel e no Google Planilhas em português.
export function gerarPlanilha(lancamentos: Lancamento[], socios: Socio[], hoje: string, clientes: Cliente[] = []): string {
  const nome = (id: string) => socios.find((s) => s.id === id)?.nome ?? ''
  const cliente = (id: string | null | undefined) => clientes.find((c) => c.id === id)?.nome ?? ''
  const celula = (v: string) => (/[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
  const linhas = [...lancamentos]
    .sort((a, b) => a.data.localeCompare(b.data) || a.criadoEm.localeCompare(b.criadoEm))
    .map((l) => [
      l.data.split('-').reverse().join('/'),
      l.tipo === 'entrada' ? 'Entrada' : 'Saída',
      (l.tipo === 'entrada' ? l.valor : -l.valor) / 100,
      nomeCategoria(l.categoria),
      l.descricao,
      cliente(l.clienteId),
      pendente(l, hoje) ? (l.tipo === 'entrada' ? 'A receber' : 'A pagar') : 'Feito',
      nome(l.socioId),
    ])
    .map(([data, tipo, valor, categoria, descricao, doCliente, situacao, quem]) =>
      [data, tipo, String(valor).replace('.', ','), categoria, descricao, doCliente, situacao, quem].map((v) => celula(String(v))).join(';'))
  return '\ufeff' + ['Data;Tipo;Valor;Categoria;Descrição;Cliente;Situação;Lançado por', ...linhas].join('\r\n')
}

export function baixar(nomeArquivo: string, conteudo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = nomeArquivo
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
