import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { ErroAcesso, type Dados, type Repositorio } from './repositorio'
import type { Cliente, ContaFixa, Lancamento, RegistroFixa } from './tipos'

// Banco e login de verdade (Supabase). As regras de quem pode o quê ficam no banco
// (supabase/schema.sql): cada pessoa só vê a própria empresa e só altera o que ele lançou.

const URL_SB = import.meta.env.VITE_SUPABASE_URL as string | undefined
const CHAVE = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
export const temSupabase = Boolean(URL_SB && CHAVE)

let cliente: SupabaseClient | null = null
function sb(): SupabaseClient {
  if (!cliente) {
    cliente = createClient(URL_SB!, CHAVE!, {
      auth: { storageKey: 'zelus:auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  }
  return cliente
}

type Linha = {
  id: string; socio_id: string; tipo: Lancamento['tipo']; valor: number | string; categoria: string | null; descricao: string
  data: string; previsto: boolean; origem: Lancamento['origem']; criado_em: string; editado_em: string | null
  fixa_id: string | null; fixa_mes: string | null; cliente_id: string | null
}
type LinhaCliente = { id: string; nome: string; socio_id: string; criado_em: string; concluido_em: string | null }
const paraCliente = (r: LinhaCliente): Cliente => ({ id: r.id, nome: r.nome, socioId: r.socio_id, criadoEm: r.criado_em, concluidoEm: r.concluido_em })

type LinhaFixa = {
  id: string; socio_id: string; nome: string; valor: number | string; categoria: string | null; dia: number; inicio: string
  fim: string | null; valor_varia: boolean; lancar_sozinho: boolean; criado_em: string; editado_em: string | null
}
type LinhaRegistro = { fixa_id: string; mes: string; situacao: RegistroFixa['situacao']; lancamento_id: string | null; socio_id: string }

const paraContaFixa = (r: LinhaFixa): ContaFixa => ({
  id: r.id, socioId: r.socio_id, nome: r.nome, valor: Number(r.valor), categoria: r.categoria, dia: r.dia, inicio: r.inicio, fim: r.fim,
  valorVaria: r.valor_varia, lancarSozinho: r.lancar_sozinho, criadoEm: r.criado_em, editadoEm: r.editado_em ?? undefined,
})

const paraLancamento = (r: Linha): Lancamento => ({
  id: r.id, tipo: r.tipo, valor: Number(r.valor), categoria: r.categoria, descricao: r.descricao, data: r.data,
  previsto: r.previsto, socioId: r.socio_id, origem: r.origem, criadoEm: r.criado_em, editadoEm: r.editado_em ?? undefined,
  fixaId: r.fixa_id, fixaMes: r.fixa_mes, clienteId: r.cliente_id ?? null,
})

type ErroBruto = { message?: string; code?: string; name?: string; status?: number } | null

function falha(erro: ErroBruto): never {
  const texto = `${erro?.name ?? ''} ${erro?.message ?? ''}`
  if (/fetch|network|Load failed|Retryable/i.test(texto) || erro?.status === 0) throw new ErroAcesso('sem_internet')
  if (/convite_invalido/.test(texto)) throw new ErroAcesso('convite_invalido')
  if (/empresa_completa/.test(texto)) throw new ErroAcesso('empresa_completa')
  if (/ja_lancada/.test(texto)) throw new ErroAcesso('ja_lancada')
  if (erro?.code === '42501' || /row-level security|permission denied|sem_permissao/i.test(texto)) throw new ErroAcesso('sem_permissao')
  throw new ErroAcesso('falhou')
}

export function criarRepositorioSupabase(): Repositorio {
  let empresaId: string | null = null

  const usuario = async () => {
    const { data } = await sb().auth.getSession()
    const user = data.session?.user
    if (!user) throw new ErroAcesso('sem_permissao')
    return user
  }
  // A empresa vem do carregar(). Quem abre pela cópia do aparelho pode gravar antes de a busca terminar:
  // aí busca só a empresa aqui, em vez de recusar a gravação.
  const minhaEmpresa = async (): Promise<string> => {
    if (empresaId) return empresaId
    const user = await usuario()
    const { data, error } = await sb().from('socios').select('empresa_id').eq('usuario_id', user.id).maybeSingle()
    if (error) falha(error)
    if (!data) throw new ErroAcesso('sem_permissao')
    empresaId = data.empresa_id as string
    return empresaId
  }

  return {
    async conta() {
      const { data } = await sb().auth.getSession()
      const user = data.session?.user
      if (!user) return null
      return { id: user.id, email: user.email ?? '', nome: String(user.user_metadata?.nome ?? '') }
    },
    async criarConta(nome, email, senha) {
      const { data, error } = await sb().auth.signUp({ email, password: senha, options: { data: { nome } } })
      if (error) {
        if (error.code === 'user_already_exists' || error.code === 'email_exists') throw new ErroAcesso('ja_existe')
        falha(error)
      }
      // Projeto com confirmação de e-mail ligada não devolve sessão: tenta entrar para avisar direito.
      if (!data.session) {
        const r = await sb().auth.signInWithPassword({ email, password: senha })
        if (r.error) throw new ErroAcesso(r.error.code === 'email_not_confirmed' ? 'confirmar_email' : 'ja_existe')
      }
    },
    async entrar(email, senha) {
      const { error } = await sb().auth.signInWithPassword({ email, password: senha })
      if (error) {
        if (error.code === 'invalid_credentials' || error.status === 400) throw new ErroAcesso('nao_confere')
        falha(error)
      }
    },
    async sair() {
      empresaId = null
      await sb().auth.signOut({ scope: 'local' })
    },
    async pedirNovaSenha(email) {
      const { error } = await sb().auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/nova-senha` })
      if (error) falha(error)
    },
    async trocarSenha(senha) {
      const { error } = await sb().auth.updateUser({ password: senha })
      if (error) falha(error)
    },
    async carregar(): Promise<Dados> {
      const user = await usuario()
      const eu = await sb().from('socios').select('id, empresa_id').eq('usuario_id', user.id).maybeSingle()
      if (eu.error) falha(eu.error)
      if (!eu.data) {
        empresaId = null
        return { empresa: null, socios: [], lancamentos: [], contasFixas: [], registros: [], clientes: [], meuSocioId: null }
      }
      const id = eu.data.empresa_id as string
      // Lança as contas fixas que venceram. O registro do mês no banco impede lançar duas vezes
      // quando os dois celulares abrem ao mesmo tempo. Se falhar, tenta de novo na próxima vez.
      const gerou = await sb().rpc('gerar_contas_fixas')
      if (gerou.error && /fetch|network|Load failed/i.test(gerou.error.message)) falha(gerou.error)
      const [empresa, socios, fixas, registros, clientes] = await Promise.all([
        sb().from('empresas').select('id, nome, saldo_inicial, saldo_inicial_data, codigo_convite, meta_valor, meta_inicio, meta_fim').eq('id', id).single(),
        sb().from('socios').select('id, nome').eq('empresa_id', id).order('ordem').order('criado_em'),
        sb().from('contas_fixas').select('*').eq('empresa_id', id).order('dia').order('criado_em'),
        sb().from('contas_fixas_meses').select('fixa_id, mes, situacao, lancamento_id, socio_id').eq('empresa_id', id),
        sb().from('clientes').select('id, nome, socio_id, criado_em, concluido_em').eq('empresa_id', id).order('criado_em'),
      ])
      if (empresa.error) falha(empresa.error)
      if (socios.error) falha(socios.error)
      if (fixas.error) falha(fixas.error)
      if (registros.error) falha(registros.error)
      if (clientes.error) falha(clientes.error)
      const linhas: Linha[] = []
      for (let de = 0; ; de += 1000) {
        const r = await sb().from('lancamentos').select('*').eq('empresa_id', id).order('data').order('criado_em').order('id').range(de, de + 999)
        if (r.error) falha(r.error)
        linhas.push(...(r.data as Linha[]))
        if (r.data.length < 1000) break
      }
      empresaId = id
      const e = empresa.data
      return {
        empresa: {
          id: e.id, nome: e.nome, codigoConvite: e.codigo_convite,
          saldoInicial: e.saldo_inicial != null && e.saldo_inicial_data ? { valor: Number(e.saldo_inicial), data: e.saldo_inicial_data } : null,
          meta: e.meta_valor != null && e.meta_inicio && e.meta_fim ? { valor: Number(e.meta_valor), inicio: e.meta_inicio, fim: e.meta_fim } : null,
        },
        socios: (socios.data ?? []).map((s) => ({ id: s.id, nome: s.nome })),
        lancamentos: linhas.map(paraLancamento),
        contasFixas: ((fixas.data ?? []) as LinhaFixa[]).map(paraContaFixa),
        registros: ((registros.data ?? []) as LinhaRegistro[]).map((r) => ({ fixaId: r.fixa_id, mes: r.mes, situacao: r.situacao, lancamentoId: r.lancamento_id, socioId: r.socio_id })),
        clientes: ((clientes.data ?? []) as LinhaCliente[]).map(paraCliente),
        meuSocioId: eu.data.id as string,
      }
    },
    async criarEmpresa(nomeEmpresa, nome) {
      const { error } = await sb().rpc('criar_empresa', { p_empresa: nomeEmpresa, p_nome: nome, p_funcao: '' })
      if (error) falha(error)
    },
    async verConvite(codigo) {
      const { data, error } = await sb().rpc('ver_convite', { p_codigo: codigo })
      if (error) falha(error)
      const linha = (data as { empresa: string; socio: string }[] | null)?.[0]
      return linha ? { empresa: linha.empresa, socio: linha.socio ?? '' } : null
    },
    async entrarNaEmpresa(codigo, nome) {
      const { error } = await sb().rpc('entrar_na_empresa', { p_codigo: codigo, p_nome: nome, p_funcao: '' })
      if (error) falha(error)
    },
    async salvarEmpresa(mudancas) {
      const id = await minhaEmpresa()
      const { error } = await sb().from('empresas').update({
        nome: mudancas.nome,
        saldo_inicial: mudancas.saldoInicial?.valor ?? null,
        saldo_inicial_data: mudancas.saldoInicial?.data ?? null,
      }).eq('id', id)
      if (error) falha(error)
    },
    async salvarPerfil(nome) {
      const user = await usuario()
      const { error } = await sb().from('socios').update({ nome }).eq('usuario_id', user.id)
      if (error) falha(error)
    },
    async adicionar(novos) {
      const id = await minhaEmpresa()
      const { error } = await sb().from('lancamentos').insert(novos.map((l) => ({
        id: l.id, empresa_id: id, socio_id: l.socioId, tipo: l.tipo, valor: l.valor, categoria: l.categoria,
        descricao: l.descricao.slice(0, 140), data: l.data, previsto: l.previsto, origem: l.origem,
        ...(l.fixaId ? { fixa_id: l.fixaId, fixa_mes: l.fixaMes } : {}),
        ...(l.clienteId ? { cliente_id: l.clienteId } : {}),
      })))
      if (error) falha(error)
    },
    async salvarMeta(meta) {
      const id = await minhaEmpresa()
      const { error } = await sb().from('empresas').update({
        meta_valor: meta?.valor ?? null, meta_inicio: meta?.inicio ?? null, meta_fim: meta?.fim ?? null,
      }).eq('id', id)
      if (error) falha(error)
    },
    async adicionarCliente(c) {
      const id = await minhaEmpresa()
      const { error } = await sb().from('clientes').insert({ id: c.id, empresa_id: id, socio_id: c.socioId, nome: c.nome.slice(0, 60) })
      if (error) falha(error)
    },
    async atualizarCliente(c) {
      const { data, error } = await sb().from('clientes').update({ nome: c.nome.slice(0, 60), concluido_em: c.concluidoEm }).eq('id', c.id).select('id')
      if (error) falha(error)
      if (!data?.length) throw new ErroAcesso('sem_permissao')
    },
    async adicionarContaFixa(c) {
      const id = await minhaEmpresa()
      const { error } = await sb().from('contas_fixas').insert({
        id: c.id, empresa_id: id, socio_id: c.socioId, nome: c.nome.slice(0, 60), valor: c.valor, categoria: c.categoria,
        dia: c.dia, inicio: c.inicio, fim: c.fim, valor_varia: c.valorVaria, lancar_sozinho: c.lancarSozinho,
      })
      if (error) falha(error)
    },
    async atualizarContaFixa(c) {
      const { data, error } = await sb().from('contas_fixas').update({
        nome: c.nome.slice(0, 60), valor: c.valor, categoria: c.categoria, dia: c.dia, fim: c.fim, valor_varia: c.valorVaria,
        lancar_sozinho: c.lancarSozinho, editado_em: c.editadoEm ?? new Date().toISOString(),
      }).eq('id', c.id).select('id')
      if (error) falha(error)
      if (!data?.length) throw new ErroAcesso('sem_permissao')
    },
    async pagarContaFixa(fixaId, mes, valor, lancamentoId) {
      const { error } = await sb().rpc('pagar_conta_fixa', { p_fixa: fixaId, p_mes: mes, p_valor: valor, p_id: lancamentoId })
      if (error) falha(error)
    },
    async pularContaFixa(fixaId, mes) {
      const { error } = await sb().rpc('pular_conta_fixa', { p_fixa: fixaId, p_mes: mes })
      if (error) falha(error)
    },
    async atualizar(l) {
      const { data, error } = await sb().from('lancamentos').update({
        tipo: l.tipo, valor: l.valor, categoria: l.categoria, descricao: l.descricao.slice(0, 140), data: l.data,
        previsto: l.previsto, cliente_id: l.clienteId ?? null, editado_em: l.editadoEm ?? new Date().toISOString(),
      }).eq('id', l.id).select('id')
      if (error) falha(error)
      if (!data?.length) throw new ErroAcesso('sem_permissao')
    },
    async remover(id) {
      const { data, error } = await sb().from('lancamentos').delete().eq('id', id).select('id')
      if (error) falha(error)
      if (!data?.length) throw new ErroAcesso('sem_permissao')
    },
    aoMudar(avisar) {
      // Aberto pela cópia do aparelho, a empresa ainda pode estar chegando: liga o aviso assim que souber qual é.
      let canal: ReturnType<SupabaseClient['channel']> | null = null
      let parado = false
      const ligar = (idEmpresa: string) => {
        if (parado) return
        canal = sb()
          .channel(`zelus-${idEmpresa}`)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'lancamentos', filter: `empresa_id=eq.${idEmpresa}` }, avisar)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'socios', filter: `empresa_id=eq.${idEmpresa}` }, avisar)
          .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'empresas', filter: `id=eq.${idEmpresa}` }, avisar)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'contas_fixas', filter: `empresa_id=eq.${idEmpresa}` }, avisar)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'contas_fixas_meses', filter: `empresa_id=eq.${idEmpresa}` }, avisar)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'clientes', filter: `empresa_id=eq.${idEmpresa}` }, avisar)
          .subscribe()
      }
      if (empresaId) ligar(empresaId)
      else void minhaEmpresa().then(ligar).catch(() => {})
      return () => {
        parado = true
        if (canal) void sb().removeChannel(canal)
      }
    },
  }
}
