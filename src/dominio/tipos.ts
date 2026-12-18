// Tipos do domínio. Valores SEMPRE em centavos (inteiro). Datas no formato 'AAAA-MM-DD'.

export type Centavos = number
export type DataISO = string

export type StatusObra = 'andamento' | 'entregue' | 'cancelada'
export type FormaPagamento = 'pix' | 'dinheiro' | 'cartao' | 'boleto' | 'transferencia' | 'cheque'
export type TipoLancamento = 'gasto' | 'entrada' | 'retirada' | 'aporte' | 'reembolso'
export type TipoMeta = 'faturamento' | 'lucro' | 'caixa'

export type Empresa = { id: string; nome: string; saldo_inicial_centavos: Centavos }

export type Membro = { id: string; empresa_id: string; user_id: string; nome: string; participacao_pct: number | null }

export type Categoria = { id: string; nome: string; tipo: 'gasto' | 'entrada'; ordem: number; ativa: boolean }

export type Obra = {
  id: string
  titulo: string
  cliente_nome: string | null
  cliente_telefone: string | null
  valor_total_centavos: Centavos | null
  custo_previsto_centavos: Centavos | null
  status: StatusObra
  entrega_prevista: DataISO | null
  obs: string | null
  criado_por: string | null
  created_at: string
}

export type Parcela = {
  id: string
  obra_id: string
  numero: number
  rotulo: string
  valor_centavos: Centavos
  vencimento: DataISO | null
  recebida_em: DataISO | null
  forma: FormaPagamento | null
}

export type Lancamento = {
  id: string
  tipo: TipoLancamento
  valor_centavos: Centavos
  data: DataISO
  categoria_id: string | null
  obra_id: string | null
  membro_id: string | null
  pago_por: 'empresa' | 'socio'
  pago_por_membro_id: string | null
  status: 'pago' | 'a_pagar'
  vencimento: DataISO | null
  descricao: string | null
  comprovante_path: string | null
  criado_por: string | null
  created_at: string
}

export type Meta = {
  id: string
  tipo: TipoMeta
  titulo: string | null
  valor_alvo_centavos: Centavos
  inicio: DataISO
  fim: DataISO
  ativa: boolean
}

export type Recorrente = {
  id: string
  descricao: string
  valor_centavos: Centavos
  categoria_id: string | null
  dia_vencimento: number
  ativo: boolean
}

/** Tudo que as contas precisam, já carregado do banco. */
export type Base = {
  saldoInicial: Centavos
  obras: Obra[]
  parcelas: Parcela[]
  lancamentos: Lancamento[]
}
