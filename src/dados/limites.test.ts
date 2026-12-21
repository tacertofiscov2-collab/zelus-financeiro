import { beforeEach, expect, it, vi } from 'vitest'
import { criarRepositorioLocal } from './repositorio'

beforeEach(() => {
  const memoria = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => memoria.get(k) ?? null,
    setItem: (k: string, v: string) => memoria.set(k, v),
    removeItem: (k: string) => memoria.delete(k),
  })
})

async function abrir() {
  const repo = criarRepositorioLocal()
  await repo.criarConta('Paulo', 'paulo@zelus.test', 'local123')
  await repo.criarEmpresa('Oficina', 'Paulo')
  return repo
}

it.each([{ valor: 100000000000 }, { valor: NaN }, { valor: 0.5 }, { inicio: '2028-02-30' },
  { fim: '2028-13-31' }])('recusa meta inválida sem perder a anterior %j', async mudanca => {
  const repo = await abrir()
  const meta = { valor: 99999999999, inicio: '2028-02-29', fim: '2028-03-31' }
  await repo.salvarMeta(meta)
  await expect(repo.salvarMeta({ ...meta, ...mudanca })).rejects.toMatchObject({ motivo: 'falhou' })
  expect((await repo.carregar()).empresa?.meta).toEqual(meta)
})

it('desfazer restaura a mesma saída e não permite duplicar o dinheiro repetindo a operação', async () => {
  const repo = await abrir()
  const socioId = (await repo.carregar()).meuSocioId!
  const l = { id: 'a', clienteId: null, socioId, tipo: 'saida', valor: 321, categoria: null, descricao: 'Peça',
    data: '2028-02-29', criadoEm: '2028-02-29T12:34:00Z', previsto: false, origem: 'manual' } as const
  await repo.adicionar([l])
  await repo.remover(l.id)
  expect((await repo.carregar()).lancamentos).toEqual([])
  await repo.adicionar([l])
  expect((await repo.carregar()).lancamentos).toEqual([l])
  await expect(repo.adicionar([l])).rejects.toThrow()
  expect((await repo.carregar()).lancamentos).toEqual([l])
})

it.each([29, 30, 31])('salário do dia %i atravessa fevereiro bissexto e para depois do desligamento', async dia => {
  let hoje = '2028-01-31'
  const repo = criarRepositorioLocal('folha', () => hoje)
  await repo.criarConta('Lucas', 'lucas@zelus.test', 'local123')
  await repo.criarEmpresa('Oficina', 'Lucas')
  const funcionario = {
    id: 'f', nome: 'Salário João', valor: 252000, dia, inicio: '2028-01', fim: null,
    categoria: 'funcionarios', valorVaria: false, lancarSozinho: true,
    socioId: (await repo.carregar()).meuSocioId!, criadoEm: hoje,
  }
  await repo.adicionarContaFixa(funcionario)
  const janeiro = (await repo.carregar()).lancamentos
  expect(janeiro).toHaveLength(1)
  hoje = '2028-02-28'
  const reajuste = { ...funcionario, valor: 273000 }
  await repo.atualizarContaFixa(reajuste)
  expect((await repo.carregar()).lancamentos).toEqual(janeiro)
  hoje = '2028-02-29'
  const fevereiro = (await repo.carregar()).lancamentos
  expect(fevereiro).toEqual([...janeiro, expect.objectContaining({ valor: 273000, data: hoje })])
  await repo.atualizarContaFixa({ ...reajuste, fim: '2028-02' })
  hoje = '2028-03-31'
  expect((await repo.carregar()).lancamentos).toEqual(fevereiro)
})

it('não vincula venda ao cliente cadastrado em outra empresa do mesmo aparelho', async () => {
  const repo = await abrir()
  const socioId = (await repo.carregar()).meuSocioId!
  const criadoEm = '2028-01-31T10:00:00Z'
  await repo.adicionarCliente({ id: 'ana', nome: 'Ana', socioId, criadoEm, concluidoEm: null })
  await repo.sair()
  await repo.criarConta('Lucas', 'lucas@zelus.test', 'local123')
  await repo.criarEmpresa('Outra oficina', 'Lucas')
  const venda = {
    id: 'venda', tipo: 'entrada', valor: 10000, data: '2028-01-31', previsto: false, origem: 'manual',
    descricao: 'Sinal', categoria: null, criadoEm, socioId: (await repo.carregar()).meuSocioId!,
  } as const
  const indevida = { ...venda, clienteId: 'ana' }
  await expect(repo.adicionar([indevida])).rejects.toMatchObject({ motivo: 'sem_permissao' })
  await repo.adicionar([venda])
  await expect(repo.atualizar(indevida)).rejects.toMatchObject({ motivo: 'sem_permissao' })
  expect((await repo.carregar()).lancamentos).toEqual([{ ...venda, clienteId: null }])
})
