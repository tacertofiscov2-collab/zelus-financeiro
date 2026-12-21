// Tipos do domínio. Valores em centavos (inteiro) para não errar conta com vírgula.

export type Tipo = 'entrada' | 'saida'

export type Lancamento = {
  id: string
  tipo: Tipo
  valor: number // centavos, sempre positivo
  categoria: string | null
  descricao: string
  data: string // AAAA-MM-DD (dia local)
  previsto: boolean // true = ainda vai acontecer (a receber / a pagar)
  socioId: string // quem lançou; só essa pessoa altera ou exclui
  origem: 'manual' | 'extrato' | 'fixa' // fixa = lançado sozinho pela conta fixa
  criadoEm: string // ISO
  editadoEm?: string
  fixaId?: string | null // veio de uma conta fixa
  fixaMes?: string | null // mês da conta fixa que este lançamento pagou (AAAA-MM)
  clienteId?: string | null // de qual cliente (sem cliente = da marcenaria)
}

// Cliente (um serviço): para saber quanto cada um deu de lucro. Os dois criam, renomeiam e concluem.
export type Cliente = {
  id: string
  nome: string
  socioId: string // quem criou
  criadoEm: string // ISO
  concluidoEm: string | null // concluído sai da lista principal e continua nas contas
}

export type Socio = {
  id: string
  nome: string
}

// Meta de entradas (vendas, sem aporte) contadas a partir do dia em que foi criada, até o fim de um mês.
export type Meta = {
  valor: number // centavos
  inicio: string // AAAA-MM-DD: dia em que foi criada
  fim: string // AAAA-MM-DD: último dia do mês do prazo
}

export type Empresa = {
  id: string
  nome: string
  saldoInicial: { valor: number; data: string } | null // centavos, dia
  codigoConvite: string
  meta: Meta | null // uma por vez
}

// O que se repete todo mês (salário, aluguel, luz). Sempre saída. Só quem cadastrou altera ou encerra.
export type ContaFixa = {
  id: string
  socioId: string // quem cadastrou
  nome: string
  valor: number // centavos (estimado, quando o valor muda)
  categoria: string | null
  dia: number // 1 a 31; em mês mais curto cai no último dia
  inicio: string // AAAA-MM: primeiro mês
  fim: string | null // AAAA-MM: último mês (encerrada)
  valorVaria: boolean // luz, água: confirma o valor ao pagar
  lancarSozinho: boolean // vira lançamento no dia
  criadoEm: string
  editadoEm?: string
}

// Um registro por conta e por mês: impede lançamento em dobro e que um lançamento apagado ou pulado volte.
export type RegistroFixa = {
  fixaId: string
  mes: string // AAAA-MM
  situacao: 'lancada' | 'pulada'
  lancamentoId: string | null
  socioId: string // quem lançou ou pulou
}

// Cada pessoa tem a sua conta (e-mail e senha) e entra na mesma empresa.
export type Conta = { id: string; email: string; nome: string }

export type NovoLancamento = Omit<Lancamento, 'id' | 'criadoEm' | 'socioId'>

export type NovaContaFixa = Omit<ContaFixa, 'id' | 'criadoEm' | 'socioId' | 'fim'>
