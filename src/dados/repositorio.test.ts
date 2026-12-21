import { beforeEach, describe, expect, it } from 'vitest'
import { criarRepositorioLocal, ErroAcesso } from './repositorio'
import type { Cliente, ContaFixa, Lancamento } from './tipos'

// Memória no lugar do localStorage do navegador.
beforeEach(() => {
  const mapa = new Map<string, string>()
  globalThis.localStorage = {
    getItem: (k: string) => mapa.get(k) ?? null,
    setItem: (k: string, v: string) => { mapa.set(k, v) },
    removeItem: (k: string) => { mapa.delete(k) },
    clear: () => mapa.clear(),
    key: () => null,
    length: 0,
  } as Storage
})

const lancamento = (socioId: string, id = 'l1'): Lancamento => ({
  id, tipo: 'saida', valor: 1000, categoria: 'material', descricao: 'MDF', data: '2026-12-10',
  previsto: false, socioId, origem: 'manual', criadoEm: '2026-12-10T10:00:00.000Z',
})

async function empresaComDois(hoje?: () => string) {
  const repo = criarRepositorioLocal('teste', hoje)
  await repo.criarConta('Paulo', 'paulo@x.com', 'segredo1')
  await repo.criarEmpresa('Zelus', 'Paulo')
  const paulo = await repo.carregar()
  await repo.sair()
  await repo.criarConta('Lucas', 'lucas@x.com', 'segredo2')
  await repo.entrarNaEmpresa(paulo.empresa!.codigoConvite, 'Lucas')
  const lucas = await repo.carregar()
  return { repo, paulo, lucas }
}

const motivo = async (p: Promise<unknown>) => {
  try { await p } catch (e) { return e instanceof ErroAcesso ? e.motivo : 'outro' }
  return 'passou'
}

describe('contas separadas na mesma empresa', () => {
  it('a segunda pessoa entra pelo convite e vê a mesma empresa', async () => {
    const { paulo, lucas } = await empresaComDois()
    expect(lucas.empresa?.id).toBe(paulo.empresa?.id)
    expect(lucas.socios.map((s) => s.nome)).toEqual(['Paulo', 'Lucas'])
    expect(lucas.meuSocioId).not.toBe(paulo.meuSocioId)
  })

  it('um não altera nem exclui o que o outro lançou', async () => {
    const { repo, paulo, lucas } = await empresaComDois()
    await repo.adicionar([lancamento(lucas.meuSocioId!)])
    await repo.sair()
    await repo.entrar('paulo@x.com', 'segredo1')
    const visto = (await repo.carregar()).lancamentos
    expect(visto).toHaveLength(1) // vê o do Lucas
    expect(await motivo(repo.atualizar({ ...visto[0], valor: 1 }))).toBe('sem_permissao')
    expect(await motivo(repo.remover(visto[0].id))).toBe('sem_permissao')
    expect(await motivo(repo.adicionar([lancamento(lucas.meuSocioId!, 'l2')]))).toBe('sem_permissao') // não lança no nome do outro
    await repo.adicionar([lancamento(paulo.meuSocioId!, 'l3')])
    expect(await motivo(repo.atualizar({ ...lancamento(paulo.meuSocioId!, 'l3'), valor: 2000 }))).toBe('passou')
    expect(await motivo(repo.remover('l3'))).toBe('passou')
  })

  it('a empresa aceita só duas pessoas e o convite errado não entra', async () => {
    const { repo, paulo } = await empresaComDois()
    await repo.sair()
    await repo.criarConta('Outro', 'outro@x.com', 'segredo3')
    expect(await motivo(repo.verConvite(paulo.empresa!.codigoConvite))).toBe('empresa_completa')
    expect(await repo.verConvite('ERRADO12')).toBeNull()
    expect(await motivo(repo.entrarNaEmpresa(paulo.empresa!.codigoConvite, 'Outro'))).toBe('empresa_completa')
    expect(await motivo(repo.entrarNaEmpresa('ERRADO12', 'Outro'))).toBe('convite_invalido')
    expect((await repo.carregar()).empresa).toBeNull()
    await repo.sair()
    await repo.entrar('paulo@x.com', 'segredo1')
    expect((await repo.carregar()).socios.map((s) => s.nome)).toEqual(['Paulo', 'Lucas'])
  })

  it('senha errada e e-mail repetido avisam', async () => {
    const repo = criarRepositorioLocal('teste')
    await repo.criarConta('Paulo', 'paulo@x.com', 'segredo1')
    await repo.sair()
    expect(await motivo(repo.entrar('paulo@x.com', 'errada'))).toBe('nao_confere')
    expect(await motivo(repo.criarConta('R', 'paulo@x.com', 'segredo9'))).toBe('ja_existe')
  })
})

const conta = (socioId: string, parcial: Partial<ContaFixa> = {}): ContaFixa => ({
  id: 'f1', socioId, nome: 'Aluguel do galpão', valor: 250000, categoria: 'galpao', dia: 10, inicio: '2026-11', fim: null,
  valorVaria: false, lancarSozinho: true, criadoEm: '2026-11-01T10:00:00.000Z', ...parcial,
})

describe('contas fixas', () => {
  it('lança sozinha no dia, uma vez só, mesmo com os dois celulares abrindo juntos', async () => {
    let dia = '2026-11-09'
    const { repo, paulo } = await empresaComDois(() => dia)
    await repo.sair()
    await repo.entrar('paulo@x.com', 'segredo1')
    await repo.adicionarContaFixa(conta(paulo.meuSocioId!))
    expect((await repo.carregar()).lancamentos).toHaveLength(0) // ainda não venceu
    dia = '2026-11-10'
    const outro = criarRepositorioLocal('teste', () => dia) // o outro celular, mesmos dados
    const [a, b] = await Promise.all([repo.carregar(), outro.carregar()])
    expect(a.lancamentos).toHaveLength(1)
    expect(b.lancamentos).toHaveLength(1)
    expect(a.lancamentos[0]).toMatchObject({ valor: 250000, data: '2026-11-10', socioId: paulo.meuSocioId, origem: 'fixa', fixaId: 'f1', fixaMes: '2026-11' })
    expect((await repo.carregar()).lancamentos).toHaveLength(1)
  })

  it('editar vale dali para a frente: o mês já lançado não muda', async () => {
    let dia = '2026-11-15'
    const { repo, paulo } = await empresaComDois(() => dia)
    await repo.sair()
    await repo.entrar('paulo@x.com', 'segredo1')
    await repo.adicionarContaFixa(conta(paulo.meuSocioId!))
    await repo.carregar()
    await repo.atualizarContaFixa({ ...conta(paulo.meuSocioId!), valor: 300000, inicio: '2020-01' })
    dia = '2026-12-15'
    const { lancamentos, contasFixas } = await repo.carregar()
    expect(lancamentos.map((l) => [l.fixaMes, l.valor])).toEqual([['2026-11', 250000], ['2026-12', 300000]])
    expect(contasFixas[0].inicio).toBe('2026-11') // o primeiro mês não muda
  })

  it('lançamento apagado e mês pulado não voltam; encerrada para no mês seguinte', async () => {
    let dia = '2026-11-15'
    const { repo, paulo } = await empresaComDois(() => dia)
    await repo.sair()
    await repo.entrar('paulo@x.com', 'segredo1')
    await repo.adicionarContaFixa(conta(paulo.meuSocioId!))
    const [gerado] = (await repo.carregar()).lancamentos
    await repo.remover(gerado.id)
    expect((await repo.carregar()).lancamentos).toHaveLength(0)
    await repo.adicionar([gerado]) // desfazer devolve o mesmo lançamento
    expect((await repo.carregar()).lancamentos).toHaveLength(1)
    await repo.pularContaFixa('f1', '2026-12')
    dia = '2026-12-20'
    expect((await repo.carregar()).lancamentos).toHaveLength(1)
    await repo.atualizarContaFixa({ ...conta(paulo.meuSocioId!), fim: '2026-12' })
    dia = '2027-01-20'
    expect((await repo.carregar()).lancamentos).toHaveLength(1)
  })

  it('o outro vê tudo, paga no próprio nome, mas não altera, não encerra e não pula', async () => {
    const { repo, paulo, lucas } = await empresaComDois(() => '2026-11-20')
    await repo.sair()
    await repo.entrar('paulo@x.com', 'segredo1')
    await repo.adicionarContaFixa(conta(paulo.meuSocioId!, { id: 'luz', nome: 'Luz', valor: 65000, dia: 25, valorVaria: true, lancarSozinho: false }))
    expect(await motivo(repo.adicionarContaFixa(conta(lucas.meuSocioId!, { id: 'x' })))).toBe('sem_permissao')
    await repo.sair()
    await repo.entrar('lucas@x.com', 'segredo2')
    const visto = await repo.carregar()
    expect(visto.contasFixas).toHaveLength(1)
    expect(await motivo(repo.atualizarContaFixa({ ...visto.contasFixas[0], valor: 1 }))).toBe('sem_permissao')
    expect(await motivo(repo.atualizarContaFixa({ ...visto.contasFixas[0], fim: '2026-11' }))).toBe('sem_permissao')
    expect(await motivo(repo.pularContaFixa('luz', '2026-11'))).toBe('sem_permissao')
    expect(await motivo(repo.pagarContaFixa('luz', '2026-11', 71000, 'pago-1'))).toBe('passou')
    expect(await motivo(repo.pagarContaFixa('luz', '2026-11', 71000, 'pago-2'))).toBe('ja_lancada') // não paga duas vezes
    const depois = await repo.carregar()
    expect(depois.lancamentos).toEqual([expect.objectContaining({ id: 'pago-1', valor: 71000, socioId: lucas.meuSocioId, fixaId: 'luz', fixaMes: '2026-11', data: '2026-11-20' })])
    expect(depois.registros).toEqual([expect.objectContaining({ fixaId: 'luz', mes: '2026-11', situacao: 'lancada', lancamentoId: 'pago-1' })])
    // Lançamento com conta fixa inventada (sem registro) não entra.
    expect(await motivo(repo.adicionar([{ ...lancamento(lucas.meuSocioId!, 'l9'), fixaId: 'luz', fixaMes: '2026-12' }]))).toBe('sem_permissao')
  })

  it('meta com prazo fica na empresa e vale para os dois; o prazo é o fim de um mês', async () => {
    const { repo } = await empresaComDois()
    const meta = { valor: 2000000, inicio: '2026-12-20', fim: '2027-02-28' }
    await repo.salvarMeta(meta)
    expect((await repo.carregar()).empresa?.meta).toEqual(meta)
    expect(await motivo(repo.salvarMeta({ ...meta, fim: '2027-02-15' }))).toBe('falhou') // meio do mês
    expect(await motivo(repo.salvarMeta({ ...meta, fim: '2026-11-30' }))).toBe('falhou') // antes de começar
    expect(await motivo(repo.salvarMeta({ ...meta, valor: 0 }))).toBe('falhou')
    await repo.salvarMeta(null)
    expect((await repo.carregar()).empresa?.meta).toBeNull()
  })
})

describe('clientes', () => {
  const cliente = (socioId: string, id = 'c1', nome = 'Ana'): Cliente => ({ id, nome, socioId, criadoEm: '2026-12-01T10:00:00.000Z', concluidoEm: null })

  it('os dois criam e veem; os dois renomeiam e concluem; ninguém cria no nome do outro', async () => {
    const { repo, paulo, lucas } = await empresaComDois()
    await repo.adicionarCliente(cliente(lucas.meuSocioId!))
    expect(await motivo(repo.adicionarCliente(cliente(paulo.meuSocioId!, 'c2')))).toBe('sem_permissao')
    await repo.sair()
    await repo.entrar('paulo@x.com', 'segredo1')
    expect((await repo.carregar()).clientes).toEqual([cliente(lucas.meuSocioId!)])
    await repo.atualizarCliente({ ...cliente(lucas.meuSocioId!), nome: 'Ana Souza', concluidoEm: '2026-12-20T10:00:00.000Z', socioId: paulo.meuSocioId! })
    // Muda só o nome e o concluído: quem criou continua o Lucas.
    expect((await repo.carregar()).clientes).toEqual([{ ...cliente(lucas.meuSocioId!), nome: 'Ana Souza', concluidoEm: '2026-12-20T10:00:00.000Z' }])
  })

  it('lançamento com cliente: o cliente tem que ser da mesma empresa', async () => {
    const { repo, lucas } = await empresaComDois()
    await repo.adicionarCliente(cliente(lucas.meuSocioId!))
    await repo.adicionar([{ ...lancamento(lucas.meuSocioId!), clienteId: 'c1' }])
    expect((await repo.carregar()).lancamentos[0].clienteId).toBe('c1')
    expect(await motivo(repo.adicionar([{ ...lancamento(lucas.meuSocioId!, 'l2'), clienteId: 'de-outra-empresa' }]))).toBe('sem_permissao')
    expect(await motivo(repo.atualizar({ ...lancamento(lucas.meuSocioId!), clienteId: 'de-outra-empresa' }))).toBe('sem_permissao')
    await repo.atualizar({ ...lancamento(lucas.meuSocioId!), clienteId: null })
    expect((await repo.carregar()).lancamentos[0].clienteId).toBeNull()
  })
})
