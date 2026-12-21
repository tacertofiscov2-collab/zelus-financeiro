import type { Cliente, Conta, ContaFixa, Empresa, Lancamento, Meta, RegistroFixa, Socio } from './tipos'
import { ocorrenciasParaGerar } from './contas'
import { deISO, paraISO, diaNoMes, hoje as hojeDoAparelho, mesDe } from './datas'

// Camada de dados. No app publicado é o Supabase (src/dados/supabase.ts); a versão local
// guarda no aparelho e serve para a empresa de exemplo e para testar sem internet.
// As duas seguem as mesmas regras: cada pessoa tem a sua conta e só altera o que ele lançou.

export type Dados = {
  empresa: Empresa | null
  socios: Socio[]
  lancamentos: Lancamento[]
  contasFixas: ContaFixa[]
  registros: RegistroFixa[] // um por conta fixa e por mês (lançada ou pulada)
  clientes: Cliente[]
  meuSocioId: string | null
}
export type Convite = { empresa: string; socio: string }

export interface Repositorio {
  conta(): Promise<Conta | null>
  criarConta(nome: string, email: string, senha: string): Promise<void>
  entrar(email: string, senha: string): Promise<void>
  sair(): Promise<void>
  pedirNovaSenha(email: string): Promise<void>
  trocarSenha(senha: string): Promise<void>
  carregar(): Promise<Dados> // antes de buscar, lança as contas fixas que venceram (uma vez só)
  criarEmpresa(nomeEmpresa: string, nome: string): Promise<void>
  verConvite(codigo: string): Promise<Convite | null>
  entrarNaEmpresa(codigo: string, nome: string): Promise<void>
  salvarEmpresa(mudancas: Pick<Empresa, 'nome' | 'saldoInicial'>): Promise<void>
  salvarPerfil(nome: string): Promise<void>
  salvarMeta(meta: Meta | null): Promise<void>
  adicionarCliente(cliente: Cliente): Promise<void> // no próprio nome
  atualizarCliente(cliente: Cliente): Promise<void> // nome e concluído; qualquer um dos dois
  adicionarContaFixa(conta: ContaFixa): Promise<void>
  atualizarContaFixa(conta: ContaFixa): Promise<void> // só quem cadastrou; vale dali para a frente
  pagarContaFixa(fixaId: string, mes: string, valor: number, lancamentoId: string): Promise<void> // qualquer um dos dois, no próprio nome
  pularContaFixa(fixaId: string, mes: string): Promise<void> // "Não paguei este mês": só quem cadastrou
  adicionar(lancamentos: Lancamento[]): Promise<void>
  atualizar(lancamento: Lancamento): Promise<void>
  remover(id: string): Promise<void>
  aoMudar(avisar: () => void): () => void
}

export type Motivo = 'ja_existe' | 'nao_confere' | 'convite_invalido' | 'empresa_completa' | 'sem_permissao' | 'sem_internet' | 'confirmar_email' | 'ja_lancada' | 'falhou'

export class ErroAcesso extends Error {
  motivo: Motivo
  constructor(motivo: Motivo) {
    super(motivo)
    this.motivo = motivo
  }
}

export function novoId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  const h = () => Math.floor(Math.random() * 0x10000).toString(16).padStart(4, '0')
  return `${h()}${h()}-${h()}-4${h().slice(1)}-a${h().slice(1)}-${h()}${h()}${h()}`
}

export function novoCodigo(): string {
  const letras = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  return Array.from({ length: 8 }, () => letras[Math.floor(Math.random() * letras.length)]).join('')
}

// ---------- versão local (no aparelho) ----------

const clienteDaEmpresa = (dados: { clientes?: Cliente[] }, clienteId: string | null | undefined) =>
  !clienteId || Boolean(dados.clientes?.some((c) => c.id === clienteId))

type ContaLocal = { id: string; nome: string; senha: string }
type EmpresaLocal = {
  empresa: Empresa
  socios: (Socio & { usuarioId: string })[]
  lancamentos: Lancamento[]
  contasFixas?: ContaFixa[]
  registros?: RegistroFixa[]
  clientes?: Cliente[]
}

function ler<T>(chave: string): T | null {
  try {
    const bruto = localStorage.getItem(chave)
    return bruto ? (JSON.parse(bruto) as T) : null
  } catch {
    return null
  }
}

function gravar(chave: string, valor: unknown) {
  localStorage.setItem(chave, JSON.stringify(valor))
}

async function resumoSenha(email: string, senha: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${email}:${senha}:zelus`)
  if (!crypto.subtle) return btoa(String.fromCharCode(...bytes))
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export function criarRepositorioLocal(prefixo = 'zelus:local', hoje: () => string = hojeDoAparelho): Repositorio {
  const CONTAS = `${prefixo}:contas`
  const SESSAO = `${prefixo}:sessao`
  const EMPRESAS = `${prefixo}:empresas`
  const ouvintes = new Set<() => void>()

  const contas = () => ler<Record<string, ContaLocal>>(CONTAS) ?? {}
  const empresas = () => ler<Record<string, EmpresaLocal>>(EMPRESAS) ?? {}
  const sessao = (): { email: string; conta: ContaLocal } | null => {
    const email = ler<string>(SESSAO)
    const conta = email ? contas()[email] : undefined
    return email && conta ? { email, conta } : null
  }
  const exigirConta = () => {
    const s = sessao()
    if (!s) throw new ErroAcesso('sem_permissao')
    return s
  }
  const minha = (): { id: string; dados: EmpresaLocal; socio: Socio & { usuarioId: string } } | null => {
    const s = sessao()
    if (!s) return null
    for (const [id, dados] of Object.entries(empresas())) {
      const socio = dados.socios.find((x) => x.usuarioId === s.conta.id)
      if (socio) return { id, dados, socio }
    }
    return null
  }
  const exigirEmpresa = () => {
    const m = minha()
    if (!m) throw new ErroAcesso('sem_permissao')
    return m
  }
  const salvarEmpresaLocal = (id: string, dados: EmpresaLocal) => {
    gravar(EMPRESAS, { ...empresas(), [id]: dados })
    ouvintes.forEach((f) => f())
  }
  // Mesma regra da função gerar_contas_fixas do banco: o registro do mês impede lançar duas vezes.
  const gerar = (id: string, dados: EmpresaLocal): EmpresaLocal => {
    const registros = dados.registros ?? []
    const novos = ocorrenciasParaGerar(dados.contasFixas ?? [], registros, hoje())
    if (novos.length === 0) return dados
    const agora = new Date().toISOString()
    const lancamentos: Lancamento[] = novos.map((o) => ({
      id: novoId(), tipo: 'saida', valor: o.conta.valor, categoria: o.conta.categoria, descricao: o.conta.nome, data: o.data,
      previsto: false, socioId: o.conta.socioId, origem: 'fixa', criadoEm: agora, fixaId: o.conta.id, fixaMes: o.mes,
    }))
    const atualizado = {
      ...dados,
      lancamentos: [...dados.lancamentos, ...lancamentos],
      registros: [...registros, ...novos.map((o, i) => ({ fixaId: o.conta.id, mes: o.mes, situacao: 'lancada' as const, lancamentoId: lancamentos[i].id, socioId: o.conta.socioId }))],
    }
    gravar(EMPRESAS, { ...empresas(), [id]: atualizado })
    return atualizado
  }
  const registrar = (id: string, dados: EmpresaLocal, registro: RegistroFixa, lancamento?: Lancamento) => {
    const registros = dados.registros ?? []
    if (registros.some((r) => r.fixaId === registro.fixaId && r.mes === registro.mes)) throw new ErroAcesso('ja_lancada')
    salvarEmpresaLocal(id, { ...dados, registros: [...registros, registro], lancamentos: lancamento ? [...dados.lancamentos, lancamento] : dados.lancamentos })
  }
  const porCodigo = (codigo: string) =>
    Object.entries(empresas()).find(([, d]) => d.empresa.codigoConvite === codigo.trim().toUpperCase())

  return {
    async conta() {
      const s = sessao()
      return s ? { id: s.conta.id, email: s.email, nome: s.conta.nome } : null
    },
    async criarConta(nome, email, senha) {
      if (contas()[email]) throw new ErroAcesso('ja_existe')
      gravar(CONTAS, { ...contas(), [email]: { id: novoId(), nome, senha: await resumoSenha(email, senha) } })
      gravar(SESSAO, email)
    },
    async entrar(email, senha) {
      const c = contas()[email]
      if (!c || c.senha !== (await resumoSenha(email, senha))) throw new ErroAcesso('nao_confere')
      gravar(SESSAO, email)
    },
    async sair() {
      localStorage.removeItem(SESSAO)
    },
    async pedirNovaSenha() {
      // Sem e-mail na versão local.
    },
    async trocarSenha(senha) {
      const { email, conta } = exigirConta()
      gravar(CONTAS, { ...contas(), [email]: { ...conta, senha: await resumoSenha(email, senha) } })
    },
    async carregar() {
      const m = minha()
      if (!m) return { empresa: null, socios: [], lancamentos: [], contasFixas: [], registros: [], clientes: [], meuSocioId: null }
      const dados = gerar(m.id, m.dados)
      return {
        empresa: { ...dados.empresa, meta: dados.empresa.meta ?? null },
        socios: dados.socios.map(({ id, nome }) => ({ id, nome })),
        lancamentos: dados.lancamentos.map((l) => ({ ...l, clienteId: l.clienteId ?? null })),
        contasFixas: dados.contasFixas ?? [],
        registros: dados.registros ?? [],
        clientes: dados.clientes ?? [],
        meuSocioId: m.socio.id,
      }
    },
    async criarEmpresa(nomeEmpresa, nome) {
      const { conta } = exigirConta()
      if (minha()) throw new ErroAcesso('falhou')
      const id = novoId()
      salvarEmpresaLocal(id, {
        empresa: { id, nome: nomeEmpresa, saldoInicial: null, codigoConvite: novoCodigo(), meta: null },
        socios: [{ id: novoId(), nome, usuarioId: conta.id }],
        lancamentos: [],
      })
    },
    async verConvite(codigo) {
      const achado = porCodigo(codigo)
      if (!achado || achado[1].socios.length >= 2) return null
      return { empresa: achado[1].empresa.nome, socio: achado[1].socios[0]?.nome ?? '' }
    },
    async entrarNaEmpresa(codigo, nome) {
      const { conta } = exigirConta()
      if (minha()) throw new ErroAcesso('falhou')
      const achado = porCodigo(codigo)
      if (!achado) throw new ErroAcesso('convite_invalido')
      const [id, dados] = achado
      if (dados.socios.length >= 2) throw new ErroAcesso('empresa_completa')
      salvarEmpresaLocal(id, { ...dados, socios: [...dados.socios, { id: novoId(), nome, usuarioId: conta.id }] })
    },
    async salvarEmpresa(mudancas) {
      const { id, dados } = exigirEmpresa()
      salvarEmpresaLocal(id, { ...dados, empresa: { ...dados.empresa, ...mudancas } })
    },
    async salvarPerfil(nome) {
      const { id, dados, socio } = exigirEmpresa()
      salvarEmpresaLocal(id, { ...dados, socios: dados.socios.map((s) => (s.id === socio.id ? { ...s, nome } : s)) })
    },
    async salvarMeta(meta) {
      const { id, dados } = exigirEmpresa()
      // Mesmas regras do banco: valor positivo, prazo no último dia de um mês e não antes do início.
      if (meta && (
        !Number.isSafeInteger(meta.valor) || meta.valor <= 0 || meta.valor > 99999999999 ||
        paraISO(deISO(meta.inicio)) !== meta.inicio || paraISO(deISO(meta.fim)) !== meta.fim ||
        meta.fim < meta.inicio || meta.fim !== diaNoMes(mesDe(meta.fim), 31)
      )) throw new ErroAcesso('falhou')
      salvarEmpresaLocal(id, { ...dados, empresa: { ...dados.empresa, meta } })
    },
    async adicionarCliente(cliente) {
      const { id, dados, socio } = exigirEmpresa()
      if (cliente.socioId !== socio.id || !cliente.nome.trim()) throw new ErroAcesso('sem_permissao')
      salvarEmpresaLocal(id, { ...dados, clientes: [...(dados.clientes ?? []), cliente] })
    },
    async atualizarCliente(cliente) {
      const { id, dados } = exigirEmpresa()
      const atual = dados.clientes?.find((c) => c.id === cliente.id)
      if (!atual || !cliente.nome.trim()) throw new ErroAcesso('sem_permissao')
      // Só o nome e o concluído mudam (quem criou e quando continuam).
      const novo = { ...atual, nome: cliente.nome, concluidoEm: cliente.concluidoEm }
      salvarEmpresaLocal(id, { ...dados, clientes: (dados.clientes ?? []).map((c) => (c.id === cliente.id ? novo : c)) })
    },
    async adicionarContaFixa(conta) {
      const { id, dados, socio } = exigirEmpresa()
      if (conta.socioId !== socio.id) throw new ErroAcesso('sem_permissao')
      salvarEmpresaLocal(id, { ...dados, contasFixas: [...(dados.contasFixas ?? []), conta] })
    },
    async atualizarContaFixa(conta) {
      const { id, dados, socio } = exigirEmpresa()
      const atual = dados.contasFixas?.find((c) => c.id === conta.id)
      if (!atual || atual.socioId !== socio.id || conta.socioId !== socio.id) throw new ErroAcesso('sem_permissao')
      // O primeiro mês não muda depois de cadastrada (os meses já lançados ficam como estão).
      const nova = { ...conta, inicio: atual.inicio }
      salvarEmpresaLocal(id, { ...dados, contasFixas: (dados.contasFixas ?? []).map((c) => (c.id === conta.id ? nova : c)) })
    },
    async pagarContaFixa(fixaId, mes, valor, lancamentoId) {
      const { id, dados, socio } = exigirEmpresa()
      const conta = dados.contasFixas?.find((c) => c.id === fixaId)
      if (!conta || mes < conta.inicio || (conta.fim && mes > conta.fim) || valor <= 0) throw new ErroAcesso('sem_permissao')
      registrar(id, dados, { fixaId, mes, situacao: 'lancada', lancamentoId, socioId: socio.id }, {
        id: lancamentoId, tipo: 'saida', valor, categoria: conta.categoria, descricao: conta.nome, data: hoje(), previsto: false,
        socioId: socio.id, origem: 'manual', criadoEm: new Date().toISOString(), fixaId, fixaMes: mes,
      })
    },
    async pularContaFixa(fixaId, mes) {
      const { id, dados, socio } = exigirEmpresa()
      const conta = dados.contasFixas?.find((c) => c.id === fixaId)
      if (!conta || conta.socioId !== socio.id) throw new ErroAcesso('sem_permissao')
      registrar(id, dados, { fixaId, mes, situacao: 'pulada', lancamentoId: null, socioId: socio.id })
    },
    async adicionar(novos) {
      const { id, dados, socio } = exigirEmpresa()
      if (novos.some((l) => l.socioId !== socio.id)) throw new ErroAcesso('sem_permissao')
      const ids = new Set(dados.lancamentos.map(l => l.id))
      for (const l of novos) {
        if (ids.has(l.id)) throw new ErroAcesso('falhou')
        ids.add(l.id)
      }
      // Lançamento de conta fixa só volta (desfazer) se o registro do mês aponta para ele.
      const registros = dados.registros ?? []
      if (novos.some((l) => l.fixaId && !registros.some((r) => r.fixaId === l.fixaId && r.mes === l.fixaMes && r.lancamentoId === l.id))) throw new ErroAcesso('sem_permissao')
      // O cliente tem que ser da mesma empresa (no banco, a chave estrangeira com a empresa).
      if (novos.some((l) => !clienteDaEmpresa(dados, l.clienteId))) throw new ErroAcesso('sem_permissao')
      salvarEmpresaLocal(id, { ...dados, lancamentos: [...dados.lancamentos, ...novos] })
    },
    async atualizar(lancamento) {
      const { id, dados, socio } = exigirEmpresa()
      const atual = dados.lancamentos.find((l) => l.id === lancamento.id)
      if (!atual || atual.socioId !== socio.id || lancamento.socioId !== socio.id) throw new ErroAcesso('sem_permissao')
      if (!clienteDaEmpresa(dados, lancamento.clienteId)) throw new ErroAcesso('sem_permissao')
      salvarEmpresaLocal(id, { ...dados, lancamentos: dados.lancamentos.map((l) => (l.id === lancamento.id ? lancamento : l)) })
    },
    async remover(lancamentoId) {
      const { id, dados, socio } = exigirEmpresa()
      const atual = dados.lancamentos.find((l) => l.id === lancamentoId)
      if (!atual || atual.socioId !== socio.id) throw new ErroAcesso('sem_permissao')
      salvarEmpresaLocal(id, { ...dados, lancamentos: dados.lancamentos.filter((l) => l.id !== lancamentoId) })
    },
    aoMudar(avisar) {
      ouvintes.add(avisar)
      return () => { ouvintes.delete(avisar) }
    },
  }
}

// Empresa de exemplo: grava a empresa e as duas contas e entra como a primeira pessoa.
export function prepararExemplo(prefixo: string, dados: EmpresaLocal, contasExemplo: Record<string, ContaLocal>, emailEntrar: string) {
  gravar(`${prefixo}:contas`, contasExemplo)
  gravar(`${prefixo}:empresas`, { [dados.empresa.id]: dados })
  gravar(`${prefixo}:sessao`, emailEntrar)
}

export type { EmpresaLocal, ContaLocal }
