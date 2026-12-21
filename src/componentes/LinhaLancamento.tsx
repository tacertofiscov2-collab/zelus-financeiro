import { Avatar } from './Basicos'
import { useLoja } from '../estado/Loja'
import { nomeCategoria } from '../dados/categorias'
import { primeiroNome, reaisDoTipo } from '../dados/formatar'
import { pendente, type Ocorrencia } from '../dados/contas'
import { dataCurta } from '../dados/datas'
import type { Lancamento, Socio, Tipo } from '../dados/tipos'

type Props = { l: Lancamento; socios: Socio[]; hoje: string; abrir: (l: Lancamento) => void; mostrarData?: boolean; semQuem?: boolean; semCategoria?: boolean; semCliente?: boolean }

// Uma linha da lista: o quê e o valor (entrada em verde com "+", saída em vermelho com "−").
// Sempre duas linhas de texto; a segunda nunca repete o tipo: categoria, cliente, Fixa (e quem lançou, na Empresa).
// Sem quem (Histórico): é tudo da pessoa, então não tem a bolinha com a inicial.
// Sem cliente: na tela do próprio cliente, o nome dele não se repete.
export function LinhaLancamento({ l, socios, hoje, abrir, mostrarData = false, semQuem = false, semCategoria = false, semCliente = false }: Props) {
  const { clientes } = useLoja()
  const socio = socios.find((s) => s.id === l.socioId)
  const cliente = semCliente ? undefined : clientes.find((c) => c.id === l.clienteId)
  const titulo = l.descricao || (l.categoria ? nomeCategoria(l.categoria) : cliente?.nome ?? (l.tipo === 'entrada' ? 'Entrada' : 'Saída'))
  const tituloCategoria = !l.descricao && Boolean(l.categoria)
  const tituloCliente = !l.descricao && !l.categoria && Boolean(cliente)
  const partes = [
    mostrarData ? dataCurta(l.data) : null,
    semCategoria || tituloCategoria ? null : nomeCategoria(l.categoria),
    cliente && !tituloCliente ? cliente.nome : null,
    l.fixaId ? 'Fixa' : null,
    semQuem ? null : primeiroNome(socio?.nome ?? ''),
  ].filter(Boolean)
  const aindaVai = pendente(l, hoje)
  const situacao = !aindaVai ? null : l.data < hoje ? 'atrasado' : l.tipo === 'entrada' ? 'A receber' : 'A pagar'
  return (
    <Linha
      socio={semQuem ? null : socio} socios={socios} titulo={titulo} detalhe={partes.length ? partes.join(' · ') : 'Sem cliente'}
      valor={l.valor} tipo={l.tipo} situacao={situacao} abrir={() => abrir(l)}
    />
  )
}

// Conta fixa que ainda vai ser paga (ou que atrasou). Aparece em Próximos 30 dias.
export function LinhaOcorrencia({ o, socios, hoje, abrir }: { o: Ocorrencia; socios: Socio[]; hoje: string; abrir: (o: Ocorrencia) => void }) {
  const socio = socios.find((s) => s.id === o.conta.socioId)
  const partes = [dataCurta(o.data), 'Fixa', primeiroNome(socio?.nome ?? '')]
  return (
    <Linha
      socio={socio} socios={socios} titulo={o.conta.nome} detalhe={partes.join(' · ')} valor={o.conta.valor} tipo="saida"
      situacao={o.data < hoje ? 'atrasada' : 'A pagar'} abrir={() => abrir(o)}
    />
  )
}

type LinhaProps = {
  socio: Socio | undefined | null; socios: Socio[]; titulo: string; detalhe: string; valor: number; tipo: Tipo
  situacao: string | null; abrir: () => void
}

function Linha({ socio, socios, titulo, detalhe, valor, tipo, situacao, abrir }: LinhaProps) {
  const atrasado = situacao === 'atrasado' || situacao === 'atrasada'
  return (
    <button onClick={abrir} className="flex w-full items-start gap-3 py-2.5 text-left active:opacity-60">
      {socio !== null ? <Avatar socio={socio} socios={socios} tamanho={36} /> : null}
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-[16px] leading-snug break-words">{titulo}</span>
        <span className="block text-[14px] leading-snug text-texto-suave">{detalhe}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end text-right">
        <span className={`numeros text-[16px] font-medium leading-snug whitespace-nowrap ${tipo === 'entrada' ? 'text-entrada' : 'text-saida'}`}>
          {reaisDoTipo(valor, tipo)}
        </span>
        {atrasado ? (
          <span className="mt-0.5 rounded-full bg-atrasado-fundo px-2 text-[12px] leading-[20px] font-semibold text-atrasado">{situacao === 'atrasada' ? 'Atrasada' : 'Atrasado'}</span>
        ) : situacao ? (
          <span className="text-[13px] leading-snug text-aviso">{situacao}</span>
        ) : null}
      </span>
    </button>
  )
}
