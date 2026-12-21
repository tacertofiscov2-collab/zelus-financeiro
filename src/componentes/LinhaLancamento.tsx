import { Avatar } from './Basicos'
import { useLoja } from '../estado/Loja'
import { nomeCategoria } from '../dados/categorias'
import { primeiroNome, reaisDoTipo } from '../dados/formatar'
import { pendente, type Ocorrencia } from '../dados/contas'
import { dataCurta } from '../dados/datas'
import type { Lancamento, Socio, Tipo } from '../dados/tipos'

type Props = { l: Lancamento; socios: Socio[]; hoje: string; abrir: (l: Lancamento) => void; mostrarData?: boolean; semQuem?: boolean; semCliente?: boolean }

// Uma linha da lista: o quê e o valor (entrada em verde com "+", saída em vermelho com "−").
// Sempre duas linhas de texto; a segunda nunca repete o tipo: categoria, cliente, Fixa (e quem lançou, na Empresa).
// Sem quem (Histórico): é tudo da pessoa, então não tem a bolinha com a inicial.
// Sem cliente: na tela do próprio cliente, o nome dele não se repete.
export function LinhaLancamento({ l, socios, hoje, abrir, mostrarData = false, semQuem = false, semCliente = false }: Props) {
  const { clientes } = useLoja()
  const socio = socios.find((s) => s.id === l.socioId)
  const cliente = semCliente ? undefined : clientes.find((c) => c.id === l.clienteId)
  const titulo = l.descricao || (l.categoria ? nomeCategoria(l.categoria) : cliente?.nome ?? (l.tipo === 'entrada' ? 'Entrada' : 'Saída'))
  const partes = [
    mostrarData ? dataCurta(l.data) : null,
    l.categoria ? nomeCategoria(l.categoria) : null,
    cliente?.nome,
    l.fixaId ? 'Fixa' : null,
    semQuem ? null : primeiroNome(socio?.nome ?? ''),
  ]
  const situacao = !pendente(l, hoje) ? null
    : l.data < hoje ? 'Atrasado'
    : mostrarData ? null
    : l.tipo === 'entrada' ? 'A receber' : 'A pagar'
  return (
    <Linha
      socio={semQuem ? null : socio} socios={socios} titulo={titulo} partes={partes}
      valor={l.valor} tipo={l.tipo} situacao={situacao} abrir={() => abrir(l)}
    />
  )
}

// Conta fixa que ainda vai ser paga (ou que atrasou). Aparece em Próximos 30 dias.
export function LinhaOcorrencia({ o, socios, hoje, abrir }: { o: Ocorrencia; socios: Socio[]; hoje: string; abrir: (o: Ocorrencia) => void }) {
  const socio = socios.find((s) => s.id === o.conta.socioId)
  const partes = [dataCurta(o.data), nomeCategoria(o.conta.categoria), 'Fixa', primeiroNome(socio?.nome ?? '')]
  return (
    <Linha
      socio={socio} socios={socios} titulo={o.conta.nome} partes={partes} valor={o.conta.valor} tipo="saida"
      situacao={o.data < hoje ? 'Atrasada' : null} abrir={() => abrir(o)}
    />
  )
}

type LinhaProps = {
  socio: Socio | undefined | null; socios: Socio[]; titulo: string; partes: (string | null | undefined)[]; valor: number; tipo: Tipo
  situacao: string | null; abrir: () => void
}

function Linha({ socio, socios, titulo, partes, valor, tipo, situacao, abrir }: LinhaProps) {
  const atrasado = situacao === 'Atrasado' || situacao === 'Atrasada'
  const detalhe = partes.filter((p) => p && p.toLowerCase() !== titulo.trim().toLowerCase()).join(' · ')
  return (
    <button onClick={abrir} className="flex w-full items-start gap-3 py-2.5 text-left active:opacity-60">
      {socio !== null ? <Avatar socio={socio} socios={socios} tamanho={36} /> : null}
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-[16px] leading-snug break-words">{titulo}</span>
        <span className="block truncate text-[14px] leading-snug text-texto-suave">
          {situacao && <span className={atrasado ? 'text-atrasado' : 'text-aviso'}>{situacao}</span>}
          {situacao && detalhe ? ' · ' : null}
          {detalhe || (!situacao && 'Sem cliente')}
        </span>
      </span>
      <span className={`numeros shrink-0 text-[16px] font-medium leading-snug whitespace-nowrap ${tipo === 'entrada' ? 'text-entrada' : 'text-saida'}`}>
        {reaisDoTipo(valor, tipo)}
      </span>
    </button>
  )
}
