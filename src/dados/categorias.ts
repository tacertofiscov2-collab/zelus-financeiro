import type { Tipo } from './tipos'

// Categorias de uma marcenaria de planejados pequena. A ordem é a de uso mais comum.
export type Categoria = { id: string; nome: string; tipo: Tipo }

export const CATEGORIAS: Categoria[] = [
  { id: 'material', nome: 'Material', tipo: 'saida' },
  { id: 'ferragens', nome: 'Ferragens', tipo: 'saida' },
  { id: 'galpao', nome: 'Galpão e contas', tipo: 'saida' },
  { id: 'transporte', nome: 'Frete e combustível', tipo: 'saida' },
  { id: 'mao_de_obra', nome: 'Mão de obra', tipo: 'saida' },
  { id: 'funcionarios', nome: 'Funcionários', tipo: 'saida' },
  { id: 'maquinas', nome: 'Máquinas e ferramentas', tipo: 'saida' },
  { id: 'impostos', nome: 'Impostos e taxas', tipo: 'saida' },
  { id: 'retirada', nome: 'Retirada', tipo: 'saida' },
  { id: 'outros_saida', nome: 'Outros', tipo: 'saida' },
  { id: 'sinal', nome: 'Sinal de cliente', tipo: 'entrada' },
  { id: 'pagamento', nome: 'Pagamento de cliente', tipo: 'entrada' },
  { id: 'aporte', nome: 'Aporte', tipo: 'entrada' },
  { id: 'outros_entrada', nome: 'Outros', tipo: 'entrada' },
]

export function categoriasDo(tipo: Tipo): Categoria[] {
  return CATEGORIAS.filter((c) => c.tipo === tipo)
}

export function nomeCategoria(id: string | null): string {
  if (!id) return 'Sem categoria'
  return CATEGORIAS.find((c) => c.id === id)?.nome ?? 'Sem categoria'
}

// Palavras do extrato que indicam a categoria (sem acento, minúsculas).
const PALAVRAS: Record<string, string[]> = {
  material: ['mdf', 'madeira', 'madeireira', 'compensado', 'chapa', 'fita de borda', 'leo madeiras', 'gmad', 'duratex', 'eucatex', 'arauco', 'guararapes', 'berneck', 'cola ', 'tinta', 'verniz'],
  ferragens: ['ferrag', 'dobradi', 'corredi', 'puxador', 'blum', 'hafele', 'fgv', 'parafus', 'pistao'],
  galpao: ['aluguel', 'energia', 'enel', 'cemig', 'copel', 'light ', 'coelba', 'celpe', 'cpfl', 'equatorial', 'energisa', 'sabesp', 'copasa', 'saneago', 'agua', 'internet', 'vivo', 'claro', 'tim ', 'condominio'],
  transporte: ['posto', 'combust', 'gasolina', 'diesel', 'shell', 'ipiranga', 'petrobras', 'frete', 'uber', 'pedagio', 'estacionamento'],
  mao_de_obra: ['diaria', 'ajudante', 'montador', 'freelancer'],
  funcionarios: ['salario', 'folha de pagamento', 'fgts'],
  maquinas: ['ferramenta', 'makita', 'bosch', 'dewalt', 'leroy', 'serra', 'tupia', 'lixadeira', 'manutencao'],
  impostos: ['das ', 'simples nacional', 'receita federal', 'darf', 'inss', 'iss ', 'tarifa', 'iof', 'anuidade', 'contador', 'contabil'],
  sinal: ['sinal', 'entrada projeto'],
}

export function sugerirCategoria(descricao: string, tipo: Tipo): string | null {
  const texto = ` ${semAcento(descricao.toLowerCase())} `
  for (const [id, palavras] of Object.entries(PALAVRAS)) {
    const categoria = CATEGORIAS.find((c) => c.id === id)
    if (categoria?.tipo !== tipo) continue
    if (palavras.some((p) => texto.includes(p))) return id
  }
  return null
}

export function semAcento(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}
