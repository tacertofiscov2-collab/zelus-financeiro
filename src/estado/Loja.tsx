import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { criarRepositorioLocal, ErroAcesso, novoId, prepararExemplo, type Convite, type Dados, type Repositorio } from '../dados/repositorio'
import { criarRepositorioSupabase, temSupabase } from '../dados/supabase'
import { EMAIL_EXEMPLO, montarExemplo, PREFIXO_EXEMPLO, VERSAO_APP, VERSAO_EXEMPLO_CHAVE } from '../dados/exemplo'
import { hoje, mesDe } from '../dados/datas'
import { useAviso } from '../componentes/Avisos'
import type { Cliente, Conta, ContaFixa, Empresa, Lancamento, Meta, NovaContaFixa, NovoLancamento, RegistroFixa, Socio } from '../dados/tipos'
import type { Ocorrencia } from '../dados/contas'

// Estado do app em memória + gravação pela camada de dados. A tela muda na hora e grava
// em seguida; se a gravação falhar, volta como estava e avisa.

type Estado = {
  pronto: boolean // já sabe se tem alguém logado
  conta: Conta | null
  carregado: boolean // dados da empresa já vieram (da cópia no aparelho ou do banco)
  erroCarga: boolean // não deu para buscar e não há cópia
  empresa: Empresa | null
  socios: Socio[]
  lancamentos: Lancamento[]
  contasFixas: ContaFixa[]
  registros: RegistroFixa[]
  clientes: Cliente[]
  meuSocioId: string | null
}

type Acoes = {
  entrar: (email: string, senha: string) => Promise<void>
  criarConta: (nome: string, email: string, senha: string) => Promise<void>
  entrarComExemplo: () => Promise<void>
  sair: () => Promise<void>
  pedirNovaSenha: (email: string) => Promise<void>
  trocarSenha: (senha: string) => Promise<void>
  recarregar: () => Promise<void>
  criarEmpresa: (nomeEmpresa: string) => Promise<void>
  verConvite: (codigo: string) => Promise<Convite | null>
  entrarNaEmpresa: (codigo: string) => Promise<void>
  salvarEmpresa: (mudancas: Pick<Empresa, 'nome' | 'saldoInicial'>) => Promise<boolean>
  salvarPerfil: (nome: string) => Promise<boolean>
  lancar: (novos: NovoLancamento[]) => Promise<Lancamento[] | null>
  editar: (l: Lancamento) => Promise<boolean>
  remover: (id: string) => Promise<Lancamento | undefined>
  restaurar: (l: Lancamento) => Promise<void>
  salvarMeta: (meta: Meta | null) => Promise<boolean>
  criarCliente: (nome: string) => Promise<Cliente | null>
  salvarCliente: (cliente: Cliente) => Promise<boolean> // renomear e concluir (qualquer um dos dois)
  salvarContaFixa: (dados: NovaContaFixa, id?: string) => Promise<boolean>
  encerrarContaFixa: (id: string) => Promise<boolean>
  pagarContaFixa: (o: Ocorrencia, valor: number) => Promise<boolean>
  pularContaFixa: (o: Ocorrencia) => Promise<boolean>
}

type Loja = Estado & Acoes & { eu: Socio | null; exemplo: boolean; podeAlterar: (l: { socioId: string }) => boolean }

const Contexto = createContext<Loja | null>(null)

const VAZIO: Estado = { pronto: false, conta: null, carregado: false, erroCarga: false, empresa: null, socios: [], lancamentos: [], contasFixas: [], registros: [], clientes: [], meuSocioId: null }
const MODO = 'zelus:modo'
const CACHE = 'zelus:copia:'

// Grava o exemplo no celular junto com a versão do app.
function gravarExemplo() {
  const { empresa, contas } = montarExemplo(hoje())
  prepararExemplo(PREFIXO_EXEMPLO, empresa, contas, EMAIL_EXEMPLO)
  for (const c of Object.values(contas)) localStorage.removeItem(CACHE + c.id)
  localStorage.setItem(VERSAO_EXEMPLO_CHAVE, VERSAO_APP)
}

// Ao abrir no modo exemplo: se o app mudou de versão, o exemplo guardado é de antes e é gerado de novo.
function modoExemplo(): boolean {
  try {
    if (localStorage.getItem(MODO) !== 'exemplo') return false
    if (localStorage.getItem(VERSAO_EXEMPLO_CHAVE) !== VERSAO_APP) gravarExemplo()
    return true
  } catch {
    return false
  }
}

const lerCopia = (id: string): Dados | null => {
  try { return JSON.parse(localStorage.getItem(CACHE + id) ?? 'null') as Dados | null } catch { return null }
}
const gravarCopia = (id: string, d: Dados) => {
  try { localStorage.setItem(CACHE + id, JSON.stringify(d)) } catch { /* sem espaço: segue sem cópia */ }
}

const MENSAGEM: Record<string, string> = {
  sem_internet: 'Sem internet. Não foi salvo.',
  sem_permissao: 'Só quem lançou pode alterar este lançamento.',
  ja_lancada: 'Esta conta já foi lançada neste mês.',
}
const mensagem = (e: unknown) => MENSAGEM[e instanceof ErroAcesso ? e.motivo : ''] ?? 'Não deu para salvar. Tente de novo.'

export function LojaProvider({ children }: { children: ReactNode }) {
  const aviso = useAviso()
  const real = useMemo(() => (temSupabase ? criarRepositorioSupabase() : criarRepositorioLocal()), [])
  const deExemplo = useMemo(() => criarRepositorioLocal(PREFIXO_EXEMPLO), [])
  const [exemplo, setExemplo] = useState(modoExemplo)
  const repo = exemplo ? deExemplo : real

  const [estado, setEstado] = useState<Estado>(VAZIO)
  const atual = useRef(estado)
  useEffect(() => { atual.current = estado })
  const geracao = useRef(0) // descarta respostas antigas (ex.: saiu da conta no meio da busca)
  // Gravações em andamento. Uma busca que começou antes de uma gravação terminar não traz o que
  // acabou de ser feito; se fosse aplicada, a conta paga voltaria a aparecer por um instante.
  const escrita = useRef({ pendentes: 0, versao: 0 })

  const buscar = useCallback(async (r: Repositorio, conta: Conta, g: number) => {
    try {
      for (let tentativa = 0; ; tentativa++) {
        const versao = escrita.current.versao
        const dados = await r.carregar()
        if (g !== geracao.current) return
        const mexeu = escrita.current.pendentes > 0 || escrita.current.versao !== versao
        if (mexeu && tentativa < 3) {
          for (let i = 0; i < 40 && escrita.current.pendentes > 0; i++) await new Promise((ok) => setTimeout(ok, 150))
          continue
        }
        gravarCopia(conta.id, dados)
        setEstado((e) => ({ ...e, ...dados, carregado: true, erroCarga: false }))
        return
      }
    } catch {
      if (g !== geracao.current) return
      setEstado((e) => (e.carregado ? e : { ...e, erroCarga: true }))
    }
  }, [])

  const iniciar = useCallback(async (r: Repositorio) => {
    const g = ++geracao.current
    const conta = await r.conta()
    if (g !== geracao.current) return
    if (!conta) {
      setEstado({ ...VAZIO, pronto: true })
      return
    }
    const copia = lerCopia(conta.id)
    setEstado(copia ? { ...VAZIO, ...copia, pronto: true, conta, carregado: true } : { ...VAZIO, pronto: true, conta })
    await buscar(r, conta, g)
  }, [buscar])

  useEffect(() => { void iniciar(repo) }, [iniciar, repo])

  const recarregar = useCallback(async () => {
    const conta = atual.current.conta
    if (!conta) return
    setEstado((e) => ({ ...e, erroCarga: false }))
    await buscar(repo, conta, geracao.current)
  }, [buscar, repo])

  // O que a outra pessoa lança aparece sozinho; ao voltar para o app, busca de novo.
  const empresaId = estado.empresa?.id
  useEffect(() => {
    if (!empresaId) return
    let espera: number | undefined
    const avisar = () => { window.clearTimeout(espera); espera = window.setTimeout(() => void recarregar(), 400) }
    const parar = repo.aoMudar(avisar)
    const aoVoltar = () => { if (document.visibilityState === 'visible') avisar() }
    document.addEventListener('visibilitychange', aoVoltar)
    return () => { parar(); window.clearTimeout(espera); document.removeEventListener('visibilitychange', aoVoltar) }
  }, [repo, empresaId, recarregar])

  const acoes = useMemo<Acoes>(() => {
    const mudarLancamentos = (f: (l: Lancamento[]) => Lancamento[]) => setEstado((e) => ({ ...e, lancamentos: f(e.lancamentos) }))
    const mudarFixas = (f: (c: ContaFixa[]) => ContaFixa[]) => setEstado((e) => ({ ...e, contasFixas: f(e.contasFixas) }))
    // Gravou: a cópia do aparelho já fica com o que a pessoa acabou de fazer (abrir de novo não mostra o de antes).
    const guardarCopia = () => {
      const { conta, carregado, empresa, socios, lancamentos, contasFixas, registros, clientes, meuSocioId } = atual.current
      if (conta && carregado) gravarCopia(conta.id, { empresa, socios, lancamentos, contasFixas, registros, clientes, meuSocioId })
    }
    // Toda gravação passa por aqui, para a busca saber que há algo em andamento.
    const gravando = async <T,>(f: () => Promise<T>): Promise<T> => {
      escrita.current.pendentes++
      escrita.current.versao++
      try {
        const r = await f()
        guardarCopia()
        return r
      } finally {
        escrita.current.pendentes--
        escrita.current.versao++
      }
    }
    // Muda na tela na hora e grava; se não gravar, volta como estava e avisa.
    const tentar = async (gravar: () => Promise<void>, desfazer: () => void, mensagemErro?: string) => {
      try {
        await gravando(gravar)
        return true
      } catch (erro) {
        desfazer()
        aviso(mensagemErro && erro instanceof ErroAcesso && erro.motivo === 'sem_permissao' ? mensagemErro : mensagem(erro))
        return false
      }
    }
    const registrar = (o: Ocorrencia, r: RegistroFixa, l?: Lancamento) => {
      setEstado((e) => ({ ...e, registros: [...e.registros, r], lancamentos: l ? [...e.lancamentos, l] : e.lancamentos }))
      return () => setEstado((e) => ({
        ...e,
        registros: e.registros.filter((x) => !(x.fixaId === o.conta.id && x.mes === o.mes)),
        lancamentos: l ? e.lancamentos.filter((x) => x.id !== l.id) : e.lancamentos,
      }))
    }
    return {
      async entrar(email, senha) {
        await repo.entrar(email, senha)
        await iniciar(repo)
      },
      async criarConta(nome, email, senha) {
        await repo.criarConta(nome, email, senha)
        await iniciar(repo)
      },
      async entrarComExemplo() {
        gravarExemplo()
        localStorage.setItem(MODO, 'exemplo')
        if (exemplo) {
          await iniciar(deExemplo)
        } else {
          geracao.current++
          setEstado(VAZIO)
          setExemplo(true)
        }
      },
      async sair() {
        geracao.current++
        const conta = atual.current.conta
        await repo.sair()
        if (conta) localStorage.removeItem(CACHE + conta.id)
        if (exemplo) {
          localStorage.removeItem(MODO)
          setExemplo(false)
        }
        setEstado({ ...VAZIO, pronto: true })
      },
      pedirNovaSenha: (email) => repo.pedirNovaSenha(email),
      trocarSenha: (senha) => repo.trocarSenha(senha),
      recarregar,
      async criarEmpresa(nomeEmpresa) {
        await repo.criarEmpresa(nomeEmpresa, atual.current.conta?.nome ?? '')
        await recarregar()
      },
      verConvite: (codigo) => repo.verConvite(codigo),
      async entrarNaEmpresa(codigo) {
        await repo.entrarNaEmpresa(codigo, atual.current.conta?.nome ?? '')
        await recarregar()
      },
      async salvarEmpresa(mudancas) {
        const antes = atual.current.empresa
        if (!antes) return false
        setEstado((e) => ({ ...e, empresa: { ...antes, ...mudancas } }))
        try {
          await gravando(() => repo.salvarEmpresa(mudancas))
          return true
        } catch (erro) {
          setEstado((e) => ({ ...e, empresa: antes }))
          aviso(mensagem(erro))
          return false
        }
      },
      async salvarPerfil(nome) {
        const antes = atual.current.socios
        const meu = atual.current.meuSocioId
        setEstado((e) => ({ ...e, socios: e.socios.map((s) => (s.id === meu ? { ...s, nome } : s)) }))
        try {
          await gravando(() => repo.salvarPerfil(nome))
          return true
        } catch (erro) {
          setEstado((e) => ({ ...e, socios: antes }))
          aviso(mensagem(erro))
          return false
        }
      },
      async lancar(novos) {
        const meu = atual.current.meuSocioId
        if (!meu) return null
        const agora = new Date().toISOString()
        const completos = novos.map((n) => ({ ...n, id: novoId(), criadoEm: agora, socioId: meu }))
        const ids = new Set(completos.map((c) => c.id))
        mudarLancamentos((l) => [...l, ...completos])
        try {
          await gravando(() => repo.adicionar(completos))
          return completos
        } catch (erro) {
          mudarLancamentos((l) => l.filter((x) => !ids.has(x.id)))
          aviso(mensagem(erro))
          return null
        }
      },
      async editar(l) {
        const antes = atual.current.lancamentos.find((x) => x.id === l.id)
        if (!antes || antes.socioId !== atual.current.meuSocioId) {
          aviso(MENSAGEM.sem_permissao)
          return false
        }
        mudarLancamentos((lista) => lista.map((x) => (x.id === l.id ? l : x)))
        try {
          await gravando(() => repo.atualizar(l))
          return true
        } catch (erro) {
          mudarLancamentos((lista) => lista.map((x) => (x.id === l.id ? antes : x)))
          aviso(mensagem(erro))
          return false
        }
      },
      async remover(id) {
        const removido = atual.current.lancamentos.find((x) => x.id === id)
        if (!removido || removido.socioId !== atual.current.meuSocioId) {
          aviso(MENSAGEM.sem_permissao)
          return undefined
        }
        mudarLancamentos((lista) => lista.filter((x) => x.id !== id))
        try {
          await gravando(() => repo.remover(id))
          return removido
        } catch (erro) {
          mudarLancamentos((lista) => (lista.some((x) => x.id === id) ? lista : [...lista, removido]))
          aviso(mensagem(erro))
          return undefined
        }
      },
      async salvarMeta(meta) {
        const antes = atual.current.empresa
        if (!antes) return false
        setEstado((e) => ({ ...e, empresa: e.empresa ? { ...e.empresa, meta } : e.empresa }))
        return tentar(() => repo.salvarMeta(meta), () => setEstado((e) => ({ ...e, empresa: e.empresa ? { ...e.empresa, meta: antes.meta } : e.empresa })))
      },
      async criarCliente(nome) {
        const meu = atual.current.meuSocioId
        if (!meu || !nome.trim()) return null
        const cliente: Cliente = { id: novoId(), nome: nome.trim().slice(0, 60), socioId: meu, criadoEm: new Date().toISOString(), concluidoEm: null }
        setEstado((e) => ({ ...e, clientes: [...e.clientes, cliente] }))
        const ok = await tentar(() => repo.adicionarCliente(cliente), () => setEstado((e) => ({ ...e, clientes: e.clientes.filter((c) => c.id !== cliente.id) })))
        return ok ? cliente : null
      },
      async salvarCliente(cliente) {
        const antes = atual.current.clientes.find((c) => c.id === cliente.id)
        if (!antes || !cliente.nome.trim()) return false
        const novo = { ...antes, nome: cliente.nome.trim().slice(0, 60), concluidoEm: cliente.concluidoEm }
        const trocar = (c: Cliente) => setEstado((e) => ({ ...e, clientes: e.clientes.map((x) => (x.id === c.id ? c : x)) }))
        trocar(novo)
        return tentar(() => repo.atualizarCliente(novo), () => trocar(antes))
      },
      async salvarContaFixa(dados, id) {
        const meu = atual.current.meuSocioId
        if (!meu) return false
        const antes = id ? atual.current.contasFixas.find((c) => c.id === id) : undefined
        if (id && (!antes || antes.socioId !== meu)) {
          aviso('Só quem cadastrou pode alterar esta conta.')
          return false
        }
        const agora = new Date().toISOString()
        const conta: ContaFixa = antes
          ? { ...antes, ...dados, inicio: antes.inicio, editadoEm: agora }
          : { ...dados, id: novoId(), socioId: meu, fim: null, criadoEm: agora }
        mudarFixas((lista) => (antes ? lista.map((c) => (c.id === conta.id ? conta : c)) : [...lista, conta]))
        const ok = await tentar(
          () => (antes ? repo.atualizarContaFixa(conta) : repo.adicionarContaFixa(conta)),
          () => mudarFixas((lista) => (antes ? lista.map((c) => (c.id === conta.id ? antes : c)) : lista.filter((c) => c.id !== conta.id))),
          'Só quem cadastrou pode alterar esta conta.',
        )
        // Conta que já venceu este mês e lança sozinha: busca de novo para aparecer o lançamento.
        if (ok) void recarregar()
        return ok
      },
      async encerrarContaFixa(id) {
        const antes = atual.current.contasFixas.find((c) => c.id === id)
        if (!antes || antes.socioId !== atual.current.meuSocioId) {
          aviso('Só quem cadastrou pode encerrar esta conta.')
          return false
        }
        // Para de gerar a partir do mês seguinte (a deste mês ainda vale).
        const conta = { ...antes, fim: mesDe(hoje()), editadoEm: new Date().toISOString() }
        mudarFixas((lista) => lista.map((c) => (c.id === id ? conta : c)))
        return tentar(() => repo.atualizarContaFixa(conta), () => mudarFixas((lista) => lista.map((c) => (c.id === id ? antes : c))), 'Só quem cadastrou pode encerrar esta conta.')
      },
      async pagarContaFixa(o, valor) {
        const meu = atual.current.meuSocioId
        if (!meu) return false
        const l: Lancamento = {
          id: novoId(), tipo: 'saida', valor, categoria: o.conta.categoria, descricao: o.conta.nome, data: hoje(), previsto: false,
          socioId: meu, origem: 'manual', criadoEm: new Date().toISOString(), fixaId: o.conta.id, fixaMes: o.mes,
        }
        const desfazer = registrar(o, { fixaId: o.conta.id, mes: o.mes, situacao: 'lancada', lancamentoId: l.id, socioId: meu }, l)
        const ok = await tentar(() => repo.pagarContaFixa(o.conta.id, o.mes, valor, l.id), desfazer)
        if (!ok) void recarregar()
        return ok
      },
      async pularContaFixa(o) {
        const meu = atual.current.meuSocioId
        if (!meu || o.conta.socioId !== meu) {
          aviso('Só quem cadastrou pode pular este mês.')
          return false
        }
        const desfazer = registrar(o, { fixaId: o.conta.id, mes: o.mes, situacao: 'pulada', lancamentoId: null, socioId: meu })
        return tentar(() => repo.pularContaFixa(o.conta.id, o.mes), desfazer, 'Só quem cadastrou pode pular este mês.')
      },
      async restaurar(l) {
        mudarLancamentos((lista) => [...lista, l])
        try {
          await gravando(() => repo.adicionar([l]))
        } catch (erro) {
          mudarLancamentos((lista) => lista.filter((x) => x.id !== l.id))
          aviso(mensagem(erro))
        }
      },
    }
  }, [repo, iniciar, recarregar, exemplo, deExemplo, aviso])

  const eu = estado.socios.find((s) => s.id === estado.meuSocioId) ?? null
  const podeAlterar = useCallback((l: { socioId: string }) => l.socioId === estado.meuSocioId, [estado.meuSocioId])
  const valor = useMemo(() => ({ ...estado, ...acoes, eu, exemplo, podeAlterar }), [estado, acoes, eu, exemplo, podeAlterar])
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useLoja(): Loja {
  const loja = useContext(Contexto)
  if (!loja) throw new Error('useLoja fora do LojaProvider')
  return loja
}
