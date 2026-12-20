import { X } from 'lucide-react'
import { Folha } from './Folha'
import { Avatar } from './Basicos'
import { EditorLancamento, type ValoresLancamento } from './EditorLancamento'
import { useAviso } from './Avisos'
import { useLoja } from '../estado/Loja'
import { dataCurta, hoje, paraISO } from '../dados/datas'
import { hora, primeiroNome, reaisDoTipo } from '../dados/formatar'
import { nomeCategoria } from '../dados/categorias'
import { pendente } from '../dados/contas'
import type { Lancamento } from '../dados/tipos'

type Props = { lancamento: Lancamento | null; fechar: () => void }

// Tocar num lançamento: o meu abre para editar (o mesmo teclado de lançar, já preenchido);
// o da outra pessoa abre só para ver, porque só quem lançou altera ou exclui.
export function EditarLancamento({ lancamento, fechar }: Props) {
  const { podeAlterar } = useLoja()
  const meu = lancamento ? podeAlterar(lancamento) : true
  return (
    <>
      <Folha aberta={Boolean(lancamento) && meu} fechar={fechar} cheia rotulo="Editar lançamento">
        {lancamento && meu ? <Conteudo key={lancamento.id} l={lancamento} fechar={fechar} /> : null}
      </Folha>
      <Folha aberta={Boolean(lancamento) && !meu} fechar={fechar} titulo={lancamento?.tipo === 'entrada' ? 'Entrada' : 'Saída'}>
        {lancamento && !meu ? <SoVer key={lancamento.id} l={lancamento} /> : null}
      </Folha>
    </>
  )
}

function SoVer({ l }: { l: Lancamento }) {
  const { socios, clientes } = useLoja()
  const cliente = clientes.find((c) => c.id === l.clienteId)
  const h = hoje()
  const quem = socios.find((s) => s.id === l.socioId)
  const aindaVai = pendente(l, h)
  const atrasado = aindaVai && l.data < h
  const situacao = aindaVai ? `${atrasado ? 'Atrasado · ' : ''}${l.tipo === 'entrada' ? 'a receber' : 'a pagar'}` : null
  const linhas: [string, string][] = [
    ...(l.descricao ? [['Descrição', l.descricao] as [string, string]] : []),
    ['Categoria', `${nomeCategoria(l.categoria)}${l.fixaId ? ' · conta fixa' : ''}`],
    ...(cliente ? [['Cliente', cliente.nome] as [string, string]] : []),
    ['Data', `${dataCurta(l.data)}${situacao ? ` · ${situacao}` : ''}`],
  ]
  return (
    <div className="flex flex-col pt-1">
      <p className={`numeros font-titulo text-[40px] leading-none ${l.tipo === 'entrada' ? 'text-entrada' : 'text-saida'}`}>{reaisDoTipo(l.valor, l.tipo)}</p>
      <dl className="mt-5 flex flex-col">
        {linhas.map(([rotulo, valor]) => (
          <div key={rotulo} className="flex items-baseline justify-between gap-4 border-b border-borda/70 py-3">
            <dt className="shrink-0 text-texto-suave">{rotulo}</dt>
            <dd className={`min-w-0 text-right ${rotulo === 'Data' && atrasado ? 'font-semibold text-atrasado' : ''}`}>{valor}</dd>
          </div>
        ))}
        <div className="flex items-center justify-between gap-4 py-3">
          <dt className="shrink-0 text-texto-suave">Lançado por</dt>
          <dd className="flex min-w-0 items-center gap-2">
            <Avatar socio={quem} socios={socios} tamanho={26} />
            <span className="truncate">{primeiroNome(quem?.nome ?? '')} · {dataCurta(paraISO(new Date(l.criadoEm)))}, {hora(l.criadoEm)}</span>
          </dd>
        </div>
      </dl>
      <p className="mt-3 pb-2 text-[15px] text-texto-suave">Só {primeiroNome(quem?.nome ?? 'quem lançou')} pode alterar ou excluir este lançamento.</p>
    </div>
  )
}

function Conteudo({ l, fechar }: { l: Lancamento; fechar: () => void }) {
  const { editar, remover, restaurar } = useLoja()
  const aviso = useAviso()
  const h = hoje()
  const aindaVai = pendente(l, h)
  const atrasado = aindaVai && l.data < h

  const salvar = async (v: ValoresLancamento) => {
    const ok = await editar({ ...l, ...v, previsto: v.data > h || l.previsto, editadoEm: new Date().toISOString() })
    if (!ok) throw new Error('não salvou')
    fechar()
    aviso('Alterações salvas')
  }

  const confirmarPagamento = async () => {
    const ok = await editar({ ...l, previsto: false, data: h, editadoEm: new Date().toISOString() })
    if (!ok) return
    fechar()
    aviso(l.tipo === 'entrada' ? 'Marcado como recebido' : 'Marcado como pago')
  }

  const excluir = async () => {
    const removido = await remover(l.id)
    if (!removido) return
    fechar()
    if (removido) aviso('Lançamento excluído', { rotulo: 'Desfazer', fazer: () => void restaurar(removido) })
  }

  const quando = `${dataCurta(paraISO(new Date(l.criadoEm)))}, ${hora(l.criadoEm)}`

  return (
    <EditorLancamento
      inicial={l}
      rotuloBotao={() => 'Salvar'}
      aoConfirmar={salvar}
      topo={
        <div className="shrink-0 pt-[env(safe-area-inset-top)]">
          <div className="flex h-14 items-center justify-between px-3 [@media(max-height:600px)]:h-12">
            <button onClick={fechar} aria-label="Fechar" className="flex size-11 items-center justify-center rounded-full active:bg-destaque-suave">
              <X size={22} strokeWidth={1.75} />
            </button>
            <h2 className="text-[17px] font-semibold">Editar {l.tipo === 'entrada' ? 'entrada' : 'saída'}</h2>
            <button onClick={excluir} className="min-h-11 rounded-full px-3 text-[15px] font-semibold text-erro active:bg-destaque-suave">
              Excluir
            </button>
          </div>
          <p className="px-5 pb-3 text-center text-sm text-texto-suave [@media(max-height:600px)]:pb-1.5">
            {l.origem === 'fixa' ? 'Conta fixa, lançada sozinha' : `${l.origem === 'extrato' ? 'Importado' : 'Lançado'} por você`}{l.fixaId && l.origem !== 'fixa' ? ' · conta fixa' : ''} · {quando}
            {l.editadoEm ? ' · editado' : ''}
          </p>
        </div>
      }
      meio={
        aindaVai ? (
          <div className="mx-5 mt-3 flex min-h-12 items-center justify-between gap-3 rounded-md bg-destaque-suave pr-2 pl-4 [@media(max-height:600px)]:mt-2 [@media(max-height:600px)]:min-h-11">
            <p className={`text-[15px] ${atrasado ? 'font-semibold text-atrasado' : 'text-texto'}`}>
              {atrasado ? 'Atrasado · ' : ''}{l.tipo === 'entrada' ? 'A receber' : 'A pagar'} em {dataCurta(l.data)}
            </p>
            <button onClick={confirmarPagamento} className="min-h-10 shrink-0 rounded-sm px-3 text-[15px] font-semibold active:bg-bege">
              {l.tipo === 'entrada' ? 'Já recebi' : 'Já paguei'}
            </button>
          </div>
        ) : null
      }
    />
  )
}
