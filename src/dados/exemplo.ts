import type { ContaLocal, EmpresaLocal } from './repositorio'
import type { Cliente, ContaFixa, Empresa, Lancamento, RegistroFixa, Socio, Tipo } from './tipos'
import { diaNoMes, mesDe, somarDias, somarMeses } from './datas'
import { fimDoMes, ocorrenciasParaGerar } from './contas'

// Empresa de exemplo para testar o app sem digitar nada: 3 meses de uma marcenaria pequena,
// com previstos, um recebimento atrasado e as contas fixas. As datas acompanham o dia de hoje.

// cliente: 'a' ou 'b' = o lançamento cita o serviço daquele cliente; o resto é da marcenaria.
type Modelo = [dia: number, tipo: Tipo, reais: number, categoria: string, descricao: string, pessoa: 0 | 1, cliente?: 'a' | 'b']

const MES: Modelo[] = [
  [5, 'entrada', 7000, 'sinal', 'Sinal {a}', 1, 'a'],
  [6, 'saida', 2350, 'material', 'Chapas MDF {a}', 0, 'a'],
  [7, 'saida', 890, 'ferragens', 'Corrediças e dobradiças', 0],
  [12, 'saida', 280, 'transporte', 'Diesel da Saveiro', 0],
  [14, 'entrada', 5200, 'pagamento', '{b}', 1, 'b'],
  [15, 'saida', 2000, 'retirada', '', 0],
  [15, 'saida', 2000, 'retirada', '', 1],
  [18, 'saida', 310, 'material', 'Fita de borda e cola', 0],
  [20, 'saida', 420, 'impostos', 'DAS do mês', 1],
  [22, 'saida', 500, 'mao_de_obra', 'Diárias do montador', 0],
  [25, 'entrada', 7000, 'pagamento', 'Restante {a}', 1, 'a'],
  [27, 'saida', 180, 'maquinas', 'Disco de serra', 0],
  [28, 'saida', 150, 'transporte', 'Frete das chapas', 1],
]

const CLIENTES = [
  ['da cozinha da Ana', 'Guarda-roupa do Pedro'],
  ['da cozinha da Juliana', 'Painel de TV do Marcos'],
  ['do closet da Carla', 'Cozinha do Sérgio'],
]
// Nome de cada cliente (o mesmo par de cima). Os do primeiro mês já foram concluídos.
const NOMES_CLIENTES = [['Ana', 'Pedro'], ['Juliana', 'Marcos'], ['Carla', 'Sérgio']]
const VARIACAO = [0.9, 1.1, 1]

export const SOCIOS_EXEMPLO: Socio[] = [
  { id: 'exemplo-paulo', nome: 'Paulo' },
  { id: 'exemplo-lucas', nome: 'Lucas' },
]

// O que se repete todo mês. Paulo cadastrou os salários e o aluguel; Lucas, luz, internet e contador.
type ModeloFixa = [id: string, nome: string, reais: number, categoria: string, dia: number, pessoa: 0 | 1, valorVaria?: boolean]
const FIXAS: ModeloFixa[] = [
  ['salario-fernando', 'Salário Fernando', 2400, 'funcionarios', 20, 0],
  ['salario-tulio', 'Salário Túlio', 2200, 'funcionarios', 20, 0],
  ['aluguel', 'Aluguel do galpão', 2500, 'galpao', 10, 0],
  ['luz', 'Luz', 650, 'galpao', 15, 1, true],
  ['internet', 'Internet', 120, 'galpao', 5, 1],
  ['contador', 'Contador', 450, 'impostos', 10, 1],
]
const LUZ_PAGA = [610, 720] // os dois meses que já passaram

export function gerarExemplo(hoje: string): {
  empresa: Empresa; socios: Socio[]; lancamentos: Lancamento[]; contasFixas: ContaFixa[]; registros: RegistroFixa[]; clientes: Cliente[]
} {
  const lancamentos: Lancamento[] = []
  const clientes: Cliente[] = []
  // Lucas (vendas) cadastra o cliente no dia do primeiro lançamento dele.
  const cliente = (nome: string, data: string, concluido: boolean) => {
    const id = `exemplo-cliente-${nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')}`
    const dia = data > hoje ? hoje : data
    if (!clientes.some((c) => c.id === id)) {
      clientes.push({ id, nome, socioId: SOCIOS_EXEMPLO[1].id, criadoEm: new Date(`${dia}T07:30:00`).toISOString(), concluidoEm: concluido ? new Date(`${somarDias(dia, 30)}T18:00:00`).toISOString() : null })
    }
    return id
  }
  const atual = mesDe(hoje)
  const inicio = somarMeses(atual, -2)
  const adicionar = (data: string, tipo: Tipo, reais: number, categoria: string, descricao: string, pessoa: 0 | 1, previsto: boolean, extra: Partial<Lancamento> = {}) => {
    const i = lancamentos.length
    const hora = `${String(8 + (i % 10)).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}`
    lancamentos.push({
      id: `exemplo-${i}`, tipo, valor: Math.round(reais) * 100, categoria, descricao, data, previsto,
      socioId: SOCIOS_EXEMPLO[pessoa].id, origem: 'manual', criadoEm: new Date(`${data}T${hora}:00`).toISOString(), ...extra,
    })
    return lancamentos[i]
  }

  for (let m = -2; m <= 0; m++) {
    const mes = somarMeses(atual, m)
    const [a, b] = CLIENTES[m + 2]
    for (const [dia, tipo, reais, categoria, modelo, pessoa, quem] of MES) {
      const data = diaNoMes(mes, dia)
      const descricao = modelo.replace('{a}', a).replace('{b}', b)
      const valor = categoria === 'retirada' ? reais : Math.round((reais * VARIACAO[m + 2]) / 10) * 10
      const clienteId = quem ? cliente(NOMES_CLIENTES[m + 2][quem === 'a' ? 0 : 1], data, m === -2) : null
      adicionar(data, tipo, valor, categoria, descricao, pessoa, data > hoje, { clienteId })
    }
  }

  // O que já está combinado para o mês que vem e um recebimento que atrasou.
  adicionar(diaNoMes(somarMeses(atual, 1), 20), 'saida', 420, 'impostos', 'DAS do mês', 1, true)
  adicionar(somarDias(hoje, 12), 'entrada', 7200, 'pagamento', 'Restante da cozinha do Sérgio', 1, true, { clienteId: cliente('Sérgio', hoje, false) })
  adicionar(somarDias(hoje, -3), 'entrada', 1500, 'pagamento', 'Parcela do painel do Marcos', 1, true, { clienteId: cliente('Marcos', hoje, false) })

  // Contas fixas desde o primeiro mês do exemplo. As de valor fixo já foram lançadas sozinhas;
  // a luz (valor muda) foi paga à mão nos meses que passaram e a deste mês ainda não.
  const contasFixas: ContaFixa[] = FIXAS.map(([id, nome, reais, categoria, dia, pessoa, valorVaria = false]) => ({
    id: `exemplo-fixa-${id}`, socioId: SOCIOS_EXEMPLO[pessoa].id, nome, valor: reais * 100, categoria, dia, inicio, fim: null,
    valorVaria, lancarSozinho: !valorVaria, criadoEm: new Date(`${inicio}-01T09:00:00`).toISOString(),
  }))
  const registros: RegistroFixa[] = []
  for (const o of ocorrenciasParaGerar(contasFixas, [], hoje)) {
    const pessoa = o.conta.socioId === SOCIOS_EXEMPLO[0].id ? 0 : 1
    const l = adicionar(o.data, 'saida', o.conta.valor / 100, o.conta.categoria ?? '', o.conta.nome, pessoa, false, { origem: 'fixa', fixaId: o.conta.id, fixaMes: o.mes })
    registros.push({ fixaId: o.conta.id, mes: o.mes, situacao: 'lancada', lancamentoId: l.id, socioId: o.conta.socioId })
  }
  const luz = contasFixas.find((c) => c.valorVaria)!
  LUZ_PAGA.forEach((reais, i) => {
    const mes = somarMeses(inicio, i)
    const l = adicionar(diaNoMes(mes, luz.dia + 1), 'saida', reais, 'galpao', luz.nome, 1, false, { fixaId: luz.id, fixaMes: mes })
    registros.push({ fixaId: luz.id, mes, situacao: 'lancada', lancamentoId: l.id, socioId: luz.socioId })
  })

  return {
    empresa: {
      id: 'exemplo-empresa', nome: 'Zelus Planejados', codigoConvite: 'EXEMPLO1',
      // Meta de R$ 80.000 de vendas do primeiro mês do exemplo até o fim do mês que vem.
      meta: { valor: 8_000_000, inicio: `${inicio}-01`, fim: fimDoMes(somarMeses(atual, 1)) },
      saldoInicial: { valor: 1_500_000, data: `${inicio}-01` },
    },
    socios: SOCIOS_EXEMPLO,
    lancamentos,
    contasFixas,
    registros,
    clientes,
  }
}

// Duas contas fictícias (sem senha) na mesma empresa. Quem abre o exemplo entra como o Paulo
// e vê os lançamentos do Lucas só para consulta, como no app de verdade.
export const EMAIL_EXEMPLO = 'paulo@exemplo.zelus'
export const PREFIXO_EXEMPLO = 'zelus:exemplo'
// Versão do app quando o exemplo foi gravado no celular. Mudou a versão (nova publicação), o exemplo é gerado de novo.
export const VERSAO_EXEMPLO_CHAVE = 'zelus:exemplo:versao'
export const VERSAO_APP: string = import.meta.env.VITE_VERSAO_APP ?? 'local'

export function montarExemplo(hoje: string): { empresa: EmpresaLocal; contas: Record<string, ContaLocal> } {
  const { empresa, socios, lancamentos, contasFixas, registros, clientes } = gerarExemplo(hoje)
  return {
    empresa: { empresa, lancamentos, contasFixas, registros, clientes, socios: socios.map((s) => ({ ...s, usuarioId: `${s.id}-conta` })) },
    contas: {
      [EMAIL_EXEMPLO]: { id: `${SOCIOS_EXEMPLO[0].id}-conta`, nome: SOCIOS_EXEMPLO[0].nome, senha: '' },
      'lucas@exemplo.zelus': { id: `${SOCIOS_EXEMPLO[1].id}-conta`, nome: SOCIOS_EXEMPLO[1].nome, senha: '' },
    },
  }
}
