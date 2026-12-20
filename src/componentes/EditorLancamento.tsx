import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { CalendarDays } from 'lucide-react'
import { Botao } from './Botao'
import { Chip, Segmentado } from './Basicos'
import { Teclado } from './Teclado'
import { SeletorData } from './SeletorData'
import { ChipCliente, FolhaEscolherCliente } from './Clientes'
import { useLoja } from '../estado/Loja'
import { centavosDe, deCentavos, exibirNumero, teclar, type Tecla } from '../dados/teclado'
import { categoriasDo } from '../dados/categorias'
import { dataCurta, hoje, somarDias } from '../dados/datas'
import type { Tipo } from '../dados/tipos'

export type ValoresLancamento = { tipo: Tipo; valor: number; categoria: string | null; descricao: string; data: string; clienteId: string | null }

type Props = {
  inicial?: Partial<ValoresLancamento>
  rotuloBotao: (v: ValoresLancamento) => string
  aoConfirmar: (v: ValoresLancamento) => void | Promise<void>
  topo?: ReactNode
  meio?: ReactNode
  limparDepois?: boolean
  abrirDataAoIniciar?: boolean
}

const MAXIMO = 99_999_999_999 // R$ 999.999.999,99

// Tela de valor + teclado. Usada para lançar (limpa depois) e para editar (já vem preenchida).
export function EditorLancamento({ inicial, rotuloBotao, aoConfirmar, topo, meio, limparDepois = false, abrirDataAoIniciar = false }: Props) {
  const raiz = useRef<HTMLDivElement>(null)
  const [tipo, setTipo] = useState<Tipo>(inicial?.tipo ?? 'saida')
  const [expr, setExpr] = useState(inicial?.valor ? deCentavos(inicial.valor) : '')
  // Ao editar, o primeiro número digitado troca o valor.
  const substituir = useRef(Boolean(inicial?.valor))
  const [categoria, setCategoria] = useState<string | null>(inicial?.categoria ?? null)
  const [descricao, setDescricao] = useState(inicial?.descricao ?? '')
  const [data, setData] = useState(inicial?.data ?? hoje())
  const [clienteId, setClienteId] = useState<string | null>(inicial?.clienteId ?? null)
  const [escolhendoData, setEscolhendoData] = useState(abrirDataAoIniciar)
  const [escolhendoCliente, setEscolhendoCliente] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const { clientes } = useLoja()
  const cliente = clientes.find((c) => c.id === clienteId)

  const total = centavosDe(expr)
  const valido = total > 0 && total <= MAXIMO
  const valores: ValoresLancamento = { tipo, valor: total, categoria, descricao: descricao.trim(), data, clienteId: cliente ? cliente.id : null }

  const aoTeclar = useCallback((t: Tecla) => {
    const recomeca = substituir.current && (/^\d+$/.test(t) || t === ',')
    substituir.current = false
    setExpr((e) => teclar(recomeca ? '' : e, t))
  }, [])

  const confirmar = async () => {
    if (!valido || enviando) return
    setEnviando(true)
    try {
      try {
        await aoConfirmar(valores)
      } catch {
        return // não salvou: mantém o que foi digitado (o aviso de erro já apareceu)
      }
      if ('vibrate' in navigator) navigator.vibrate?.(14)
      if (limparDepois) {
        setExpr('')
        setCategoria(null)
        setDescricao('')
        setData(hoje())
        setClienteId(null)
      }
    } finally {
      setEnviando(false)
    }
  }
  const confirmarRef = useRef(confirmar)
  useEffect(() => { confirmarRef.current = confirmar })

  // Teclado do computador também funciona (números, vírgula, apagar, Enter para lançar).
  useEffect(() => {
    const aoApertar = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement
      if (alvo.tagName === 'INPUT' || alvo.tagName === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) return
      const folhas = document.querySelectorAll('[role="dialog"]')
      const ultima = folhas[folhas.length - 1]
      if (ultima && !ultima.contains(raiz.current)) return
      const mapa: Record<string, Tecla> = { ',': ',', '.': ',', Backspace: 'apagar', Delete: 'limpar' }
      if (/^\d$/.test(e.key)) aoTeclar(e.key as Tecla)
      else if (mapa[e.key]) aoTeclar(mapa[e.key])
      else if (e.key === 'Escape' && folhas.length === 0) aoTeclar('limpar')
      else if (e.key === 'Enter') void confirmarRef.current()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', aoApertar)
    return () => window.removeEventListener('keydown', aoApertar)
  }, [aoTeclar])

  const mudarTipo = (t: Tipo) => {
    setTipo(t)
    if (categoria && !categoriasDo(t).some((c) => c.id === categoria)) setCategoria(null)
  }

  const h = hoje()
  const futuro = data > h
  const rotuloData = futuro
    ? dataCurta(data)
    : data === h ? 'Hoje' : data === somarDias(h, -1) ? 'Ontem' : dataCurta(data)

  const numero = exibirNumero(expr)
  const tamanho = numero.length <= 6 ? 'text-[min(76px,10dvh)] [@media(max-height:600px)]:text-[min(48px,8.4dvh)]' : numero.length <= 9 ? 'text-[min(60px,8dvh)]' : 'text-[min(46px,6.2dvh)]'
  // Saída em vermelho e entrada em verde assim que tem valor; vazio fica neutro.
  const corValor = expr === '' ? 'text-texto' : tipo === 'entrada' ? 'text-entrada' : 'text-saida'

  return (
    <div ref={raiz} className="flex h-full min-h-0 flex-col">
      {topo}
      <div className="flex shrink-0 justify-center px-5">
        <Segmentado
          rotulo="Tipo do lançamento"
          largura="w-[232px]"
          valor={tipo}
          mudar={mudarTipo}
          opcoes={[{ valor: 'entrada', rotulo: 'Entrada' }, { valor: 'saida', rotulo: 'Saída' }]}
        />
      </div>

      <div className="flex min-h-[72px] flex-1 flex-col items-center justify-center px-5 [@media(max-height:600px)]:min-h-[46px]">
        <p aria-live="polite" aria-label={`Valor: R$ ${numero}`} className={`flex items-start gap-1.5 leading-none ${corValor}`}>
          <span className="mt-[0.3em] font-sans text-[22px] font-medium text-texto-suave">R$</span>
          <span className={`font-titulo tracking-[-0.01em] ${tamanho} ${expr === '' ? 'opacity-35' : ''}`}>{numero}</span>
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2 px-5">
        <button
          onClick={() => setEscolhendoData(true)}
          aria-label={`Data: ${rotuloData}${futuro ? (tipo === 'entrada' ? ', a receber' : ', a pagar') : ''}`}
          className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[15px] active:bg-destaque-suave ${futuro ? 'border-aviso/40 text-aviso' : 'border-borda text-texto'}`}
        >
          <CalendarDays size={17} strokeWidth={1.75} />
          {rotuloData}
        </button>
        <input
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
          enterKeyHint="done"
          maxLength={80}
          placeholder="Descrição (opcional)"
          aria-label="Descrição"
          className="h-10 min-w-0 flex-1 rounded-full border border-borda bg-transparent px-4 text-texto outline-none placeholder:text-texto-fraco focus:border-texto"
        />
      </div>

      {/* O cliente vem antes das categorias, separado por um fio (sem cliente = da marcenaria). */}
      <div className="sem-barra mt-2.5 flex shrink-0 items-center gap-2 overflow-x-auto px-5 py-px [@media(max-height:600px)]:mt-2">
        <ChipCliente cliente={cliente} abrir={() => setEscolhendoCliente(true)} />
        <span aria-hidden className="h-6 w-px shrink-0 bg-borda" />
        <div className="flex shrink-0 gap-2" role="group" aria-label="Categoria">
          {categoriasDo(tipo).map((c) => (
            <Chip key={c.id} ativo={categoria === c.id} onClick={() => setCategoria(categoria === c.id ? null : c.id)}>
              {c.nome}
            </Chip>
          ))}
        </div>
      </div>

      {meio ? <div className="shrink-0">{meio}</div> : null}

      <div className="min-h-[196px] max-h-[340px] flex-[2.6] basis-0 px-5 pt-3 [@media(max-height:600px)]:min-h-[156px] [@media(max-height:600px)]:pt-2">
        <Teclado aoTeclar={aoTeclar} />
      </div>
      <div className="shrink-0 px-5 pt-3 pb-3 [@media(max-height:600px)]:py-2">
        <Botao onClick={confirmar} disabled={!valido} carregando={enviando}>{rotuloBotao(valores)}</Botao>
      </div>

      <SeletorData aberta={escolhendoData} fechar={() => setEscolhendoData(false)} valor={data} mudar={setData} />
      <FolhaEscolherCliente aberta={escolhendoCliente} fechar={() => setEscolhendoCliente(false)} valor={cliente ? cliente.id : null} escolher={setClienteId} />
    </div>
  )
}
