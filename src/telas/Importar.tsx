import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { Layout, Voltar } from '../componentes/Layout'
import { Botao } from '../componentes/Botao'
import { Chip, Segmentado } from '../componentes/Basicos'
import { Folha } from '../componentes/Folha'
import { Campo } from '../componentes/Campo'
import { useAviso } from '../componentes/Avisos'
import { useLoja } from '../estado/Loja'
import { escolherMes } from '../estado/useMesSalvo'
import { lerExtrato, marcarRepetidos, type ItemExtrato } from '../dados/extrato'
import { categoriasDo, nomeCategoria } from '../dados/categorias'
import { dataCurta, hoje, mesDe } from '../dados/datas'
import { reais } from '../dados/formatar'
import type { Tipo } from '../dados/tipos'

type Grupo = 'saida' | 'entrada' | 'repetido'

// Colar o extrato (ou escolher OFX/CSV), revisar e importar. Nada entra sem a pessoa conferir.
export function Importar() {
  const [itens, setItens] = useState<ItemExtrato[] | null>(null)
  if (!itens) return <Colar ler={setItens} />
  return <Revisar itens={itens} setItens={setItens} voltar={() => setItens(null)} />
}

function Colar({ ler }: { ler: (itens: ItemExtrato[]) => void }) {
  const { lancamentos } = useLoja()
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')
  const arquivo = useRef<HTMLInputElement>(null)
  const podeColar = typeof navigator !== 'undefined' && Boolean(navigator.clipboard?.readText)

  const processar = (conteudo: string) => {
    const achados = lerExtrato(conteudo, hoje())
    if (achados.length === 0) {
      setErro('Não achamos lançamentos nesse texto. Cada lançamento precisa ter data e valor com centavos, como 15/12 Pix recebido 1.500,00.')
      return
    }
    ler(marcarRepetidos(achados, lancamentos))
  }

  const colar = async () => {
    try {
      const t = await navigator.clipboard.readText()
      if (t) { setTexto(t); setErro('') }
    } catch {
      setErro('O navegador não deixou colar. Toque e segure no campo e escolha Colar.')
    }
  }

  const escolherArquivo = async (f: File | undefined) => {
    if (!f) return
    const conteudo = await f.text()
    setTexto(conteudo)
    processar(conteudo)
  }

  return (
    <Layout abas={false}>
      <Voltar />
      <div className="flex min-h-0 flex-1 flex-col px-lado pb-fim">
        <h1 className="pt-2 font-titulo text-[30px] leading-tight">Importar extrato</h1>
        <p className="mt-2 text-texto-suave">No app ou no site do banco, copie o extrato do período e cole aqui. Arquivo OFX ou CSV também serve.</p>
        <textarea
          value={texto}
          onChange={(e) => { setTexto(e.target.value); setErro('') }}
          placeholder="Cole o extrato aqui"
          aria-label="Extrato"
          rows={9}
          className="mt-6 h-0 min-h-[160px] w-full flex-1 resize-none rounded-md border border-borda bg-superficie p-4 leading-relaxed text-texto outline-none placeholder:text-texto-fraco focus:border-texto"
        />
        {erro ? <p role="alert" className="mt-3 text-[15px] text-erro">{erro}</p> : null}
        <div className="mt-3 flex gap-2">
          {podeColar ? <Chip onClick={colar}>Colar</Chip> : null}
          <Chip onClick={() => arquivo.current?.click()}>Escolher arquivo</Chip>
          <input ref={arquivo} type="file" accept=".ofx,.csv,.txt,text/csv,text/plain" className="hidden" onChange={(e) => void escolherArquivo(e.target.files?.[0])} />
        </div>
        <Botao className="mt-8" disabled={!texto.trim()} onClick={() => processar(texto)}>Ler extrato</Botao>
      </div>
    </Layout>
  )
}

type Destino = 'empresa' | 'pessoal' | null // null = já lançado (fica de fora até escolher)

function Revisar({ itens, setItens, voltar }: { itens: ItemExtrato[]; setItens: (i: ItemExtrato[]) => void; voltar: () => void }) {
  const { lancar, remover } = useLoja()
  const navegar = useNavigate()
  const aviso = useAviso()
  // Cada linha é da empresa (padrão) ou pessoal (não é lançada). O que já foi lançado fica de fora até escolher.
  const [destino, setDestino] = useState<Map<string, Destino>>(() => new Map(itens.map((i) => [i.chave, i.repetido ? null : 'empresa'])))
  const [abertos, setAbertos] = useState<Set<Grupo>>(() => new Set(['entrada', 'saida']))
  const [editando, setEditando] = useState<ItemExtrato | null>(null)
  const [enviando, setEnviando] = useState(false)

  const grupos = useMemo(() => {
    const de = (g: Grupo) => itens.filter((i) => (g === 'repetido' ? i.repetido : !i.repetido && i.tipo === g))
    return ([['entrada', 'Entradas'], ['saida', 'Saídas'], ['repetido', 'Já lançados']] as const)
      .map(([g, nome]) => ({ g, nome, lista: de(g) }))
      .filter((x) => x.lista.length > 0)
  }, [itens])

  const escolher = (chaves: string[], d: Destino) =>
    setDestino((atual) => {
      const novo = new Map(atual)
      for (const c of chaves) novo.set(c, d)
      return novo
    })
  // O mesmo para todos: 'empresa', 'pessoal' ou null quando estão misturados.
  const deTodos = (chaves: string[]): Destino => {
    const valores = new Set(chaves.map((c) => destino.get(c) ?? null))
    return valores.size === 1 ? [...valores][0] : null
  }
  const todos = itens.map((i) => i.chave)
  const datas = itens.map((i) => i.data).sort()
  const selecionados = itens.filter((i) => destino.get(i.chave) === 'empresa')

  const importar = async () => {
    if (selecionados.length === 0) return
    setEnviando(true)
    const h = hoje()
    const novos = await lancar(selecionados.map((i) => ({
      tipo: i.tipo, valor: i.valor, categoria: i.categoria, descricao: i.descricao, data: i.data,
      previsto: i.data > h, origem: 'extrato' as const,
    })))
    if (!novos) {
      setEnviando(false)
      return
    }
    escolherMes(mesDe(datas[datas.length - 1]))
    navegar('/historico', { replace: true })
    aviso(novos.length === 1 ? '1 lançamento importado' : `${novos.length} lançamentos importados`, {
      rotulo: 'Desfazer',
      fazer: () => { for (const n of novos) void remover(n.id) },
    })
  }

  return (
    <Layout abas={false}>
      <Voltar aoVoltar={voltar} rotulo="Voltar para o extrato" />
      <div className="flex flex-col px-5">
        <h1 className="pt-2 font-titulo text-[30px] leading-tight">Revisar extrato</h1>
        <p className="mt-2 text-texto-suave">
          {itens.length === 1 ? '1 lançamento' : `${itens.length} lançamentos`}
          {datas.length ? ` de ${dataCurta(datas[0])} a ${dataCurta(datas[datas.length - 1])}` : ''}. Toque num item para mudar tipo ou categoria. O que for pessoal não é lançado.
        </p>

        <div className="mt-6 flex min-h-14 flex-col justify-center gap-2 border-b border-borda py-3">
          <span className="font-medium">Todos</span>
          <EmpresaOuPessoal rotulo="Todos" valor={deTodos(todos)} mudar={(d) => escolher(todos, d)} />
        </div>

        {grupos.map(({ g, nome, lista }) => {
          const chaves = lista.map((i) => i.chave)
          const aberto = abertos.has(g)
          const total = lista.reduce((s, i) => s + i.valor, 0)
          return (
            <section key={g} className="border-b border-borda">
              <button
                onClick={() => setAbertos((a) => { const n = new Set(a); if (n.has(g)) n.delete(g); else n.add(g); return n })}
                aria-expanded={aberto}
                className="flex min-h-12 w-full items-center gap-3 pt-2 text-left"
              >
                <span className="flex-1">
                  <span className="font-medium">{nome}</span>
                  <span className="text-texto-suave"> · {lista.length}</span>
                </span>
                <span className={`numeros text-[15px] ${g === 'entrada' ? 'text-entrada' : g === 'saida' ? 'text-saida' : 'text-texto-suave'}`}>{reais(total)}</span>
                <ChevronDown size={20} strokeWidth={1.75} className={`text-texto-suave transition-transform duration-200 ${aberto ? 'rotate-180' : ''}`} />
              </button>
              <div className="pb-3">
                <EmpresaOuPessoal rotulo={nome} valor={deTodos(chaves)} mudar={(d) => escolher(chaves, d)} />
              </div>
              {aberto ? (
                <ul className="border-t border-borda/60 pb-1">
                  {lista.map((i) => (
                    <li key={i.chave} className="border-b border-borda/60 py-2.5 last:border-b-0">
                      <button onClick={() => setEditando(i)} className="flex w-full min-w-0 items-start gap-3 text-left active:opacity-60">
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 text-[15px] break-words">{i.descricao || (i.tipo === 'entrada' ? 'Entrada' : 'Saída')}</span>
                          <span className="block text-[13px] text-texto-suave">{dataCurta(i.data)} · {nomeCategoria(i.categoria)}</span>
                        </span>
                        <span className={`numeros shrink-0 text-[15px] font-medium ${i.tipo === 'entrada' ? 'text-entrada' : 'text-saida'}`}>{i.tipo === 'entrada' ? '+' : '−'}{reais(i.valor)}</span>
                      </button>
                      <div className="pt-2">
                        <EmpresaOuPessoal rotulo={i.descricao || 'Lançamento'} valor={destino.get(i.chave) ?? null} mudar={(d) => escolher([i.chave], d)} />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          )
        })}
      </div>

      <div className="sticky bottom-0 mt-auto bg-fundo px-5 pt-4 pb-[max(env(safe-area-inset-bottom),16px)]">
        <Botao onClick={importar} disabled={selecionados.length === 0} carregando={enviando}>
          {selecionados.length === 0 ? 'Nada da empresa para importar' : selecionados.length === 1 ? 'Importar 1 lançamento' : `Importar ${selecionados.length} lançamentos`}
        </Botao>
      </div>

      <EditarItem
        item={editando}
        fechar={() => setEditando(null)}
        salvar={(novo) => {
          setItens(itens.map((i) => (i.chave === novo.chave ? novo : i)))
          setEditando(null)
        }}
      />
    </Layout>
  )
}

// A pergunta de cada linha: da empresa ou pessoal. Sem nenhum marcado = fica de fora (já lançado ou misturado).
function EmpresaOuPessoal({ rotulo, valor, mudar }: { rotulo: string; valor: Destino; mudar: (d: Destino) => void }) {
  return (
    <div role="radiogroup" aria-label={rotulo} className="flex gap-2">
      {(['empresa', 'pessoal'] as const).map((v) => (
        <button
          key={v}
          role="radio"
          aria-checked={valor === v}
          onClick={() => mudar(v)}
          className={`min-h-9 rounded-full border px-3.5 text-[14px] font-medium transition-colors duration-150 ${valor === v ? 'border-destaque bg-destaque text-destaque-texto' : 'border-borda text-texto-suave active:bg-destaque-suave'}`}
        >
          {v === 'empresa' ? 'Da empresa' : 'Pessoal'}
        </button>
      ))}
    </div>
  )
}

function EditarItem({ item, fechar, salvar }: { item: ItemExtrato | null; fechar: () => void; salvar: (i: ItemExtrato) => void }) {
  return (
    <Folha aberta={Boolean(item)} fechar={fechar} titulo={item ? reais(item.valor) : ''}>
      {item ? <ConteudoItem key={item.chave} item={item} salvar={salvar} /> : null}
    </Folha>
  )
}

function ConteudoItem({ item, salvar }: { item: ItemExtrato; salvar: (i: ItemExtrato) => void }) {
  const [tipo, setTipo] = useState<Tipo>(item.tipo)
  const [categoria, setCategoria] = useState(item.categoria)
  const [descricao, setDescricao] = useState(item.descricao)
  const mudarTipo = (t: Tipo) => {
    setTipo(t)
    if (!categoriasDo(t).some((c) => c.id === categoria)) setCategoria(null)
  }
  return (
    <div className="flex flex-col gap-6 pt-1">
      <p className="-mt-1 text-sm text-texto-suave">{dataCurta(item.data)}</p>
      <Segmentado rotulo="Tipo" valor={tipo} mudar={mudarTipo} opcoes={[{ valor: 'entrada', rotulo: 'Entrada' }, { valor: 'saida', rotulo: 'Saída' }]} />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Categoria">
        {categoriasDo(tipo).map((c) => (
          <Chip key={c.id} ativo={categoria === c.id} onClick={() => setCategoria(categoria === c.id ? null : c.id)}>{c.nome}</Chip>
        ))}
      </div>
      <Campo rotulo="Descrição" value={descricao} maxLength={80} onChange={(e) => setDescricao(e.target.value)} />
      <Botao onClick={() => salvar({ ...item, tipo, categoria, descricao: descricao.trim() })}>Pronto</Botao>
    </div>
  )
}
