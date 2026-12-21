import { useMemo, useState, type ReactNode } from 'react'
import { Chip, SeletorMes } from './Basicos'
import { Vazio } from './Estados'
import { Botao } from './Botao'
import { LinhaLancamento } from './LinhaLancamento'
import { EditarLancamento } from './EditarLancamento'
import { useLoja } from '../estado/Loja'
import { useMesSalvo } from '../estado/useMesSalvo'
import { hoje as hojeISO, mesDe, nomeDia, nomeMes } from '../dados/datas'
import { comSinal, pendente } from '../dados/contas'
import { primeiroNome, reais, reaisComSinal } from '../dados/formatar'
import type { Lancamento, Tipo } from '../dados/tipos'

type Props = {
  // 'meus': só o que eu lancei (Histórico). 'empresa': das duas pessoas, com cartões e filtro por pessoa.
  escopo: 'meus' | 'empresa'
  socioInicial?: string | null
  vazio: (mes: string) => ReactNode
  rodape?: ReactNode // aparece no fim da lista quando há lançamentos
}

type Grupo = { chave: string; titulo: string; itens: Lancamento[]; agendados: boolean }

// Lista do mês como num extrato: o que tem data futura fica em "Agendados", no topo; depois os dias,
// de hoje para trás. Todo cabeçalho tem o total do dia. Tocar num lançamento abre o lançamento.
export function ListaDoMes({ escopo, socioInicial = null, vazio, rodape }: Props) {
  const { lancamentos, socios, meuSocioId } = useLoja()
  const hoje = hojeISO()
  const doEscopo = useMemo(
    () => lancamentos.filter((l) => escopo === 'empresa' || l.socioId === meuSocioId),
    [lancamentos, escopo, meuSocioId],
  )
  const ultimo = useMemo(() => doEscopo.reduce((m, l) => (mesDe(l.data) > m ? mesDe(l.data) : m), ''), [doEscopo])
  const [mes, mudarMes, podeAvancar] = useMesSalvo(ultimo)
  const [tipo, setTipo] = useState<Tipo | null>(null)
  const [socioId, setSocioId] = useState<string | null>(socioInicial)
  const [aberto, setAberto] = useState<Lancamento | null>(null)
  const comCartoes = escopo === 'empresa'

  const base = useMemo(() => doEscopo.filter((l) => mesDe(l.data) === mes), [doEscopo, mes])
  const grupos = useMemo(() => {
    const filtrados = base.filter((l) => (!tipo || l.tipo === tipo) && (!socioId || l.socioId === socioId))
    const futuros = filtrados.filter((l) => l.data > hoje).sort((a, b) => a.data.localeCompare(b.data) || a.criadoEm.localeCompare(b.criadoEm))
    const lista: Grupo[] = futuros.length ? [{ chave: 'agendados', titulo: 'Agendados', itens: futuros, agendados: true }] : []
    const mapa = new Map<string, Lancamento[]>()
    filtrados
      .filter((l) => l.data <= hoje)
      .sort((a, b) => b.data.localeCompare(a.data) || b.criadoEm.localeCompare(a.criadoEm))
      .forEach((l) => mapa.set(l.data, [...(mapa.get(l.data) ?? []), l]))
    for (const [dia, itens] of mapa) lista.push({ chave: dia, titulo: nomeDia(dia), itens, agendados: false })
    return lista
  }, [base, tipo, socioId, hoje])

  // Mês que ainda não chegou mostra o que está previsto; os outros, o que já aconteceu.
  const futuro = mes > mesDe(hoje)
  // Os totais dos cartões não mudam com o cartão escolhido (só com a pessoa escolhida).
  const contam = base.filter((l) => (!socioId || l.socioId === socioId) && (futuro ? pendente(l, hoje) : !pendente(l, hoje)))
  const entradas = contam.filter((l) => l.tipo === 'entrada').reduce((s, l) => s + l.valor, 0)
  const saidas = contam.filter((l) => l.tipo === 'saida').reduce((s, l) => s + l.valor, 0)
  const nadaNoMes = base.length === 0
  const limpar = () => { setTipo(null); setSocioId(null) }
  const resultado = entradas - saidas
  const cartoes: { valor: Tipo | null; rotulo: string; texto: string; cor: string }[] = [
    { valor: null, rotulo: 'Tudo', texto: reaisComSinal(resultado), cor: resultado > 0 ? 'text-entrada' : resultado < 0 ? 'text-saida' : 'text-texto' },
    { valor: 'entrada', rotulo: futuro ? 'A receber' : 'Entradas', texto: reais(entradas), cor: 'text-entrada' },
    { valor: 'saida', rotulo: futuro ? 'A pagar' : 'Saídas', texto: reais(saidas), cor: 'text-saida' },
  ]
  // Os três valores com o mesmo tamanho de letra: o maior que cabe no cartão (até 16px).
  const maiorTexto = Math.max(...cartoes.map((c) => c.texto.length))
  // Largura de cada cartão = (100% − 2 vãos de 6px) ÷ 3, menos 20px de folga; cada caractere ≈ 0,6 da letra.
  const tamanhoValor = `min(16px, calc((100cqi - 72px) / ${(3 * maiorTexto * 0.6).toFixed(2)}))`

  return (
    <>
      <div className="flex flex-col gap-titulo px-lado pt-2">
        <SeletorMes mes={mes} mudar={mudarMes} podeAvancar={podeAvancar} />
        {comCartoes ? (
          <div role="radiogroup" aria-label="Mostrar" className="grid grid-cols-3 gap-1.5 [container-type:inline-size]">
            {cartoes.map((c) => {
              const ativo = tipo === c.valor
              return (
                <button
                  key={c.rotulo}
                  role="radio"
                  aria-checked={ativo}
                  onClick={() => setTipo(c.valor)}
                  className={`flex min-h-[64px] min-w-0 flex-col justify-center rounded-md border px-2.5 py-2 text-left transition-colors duration-150 ${ativo ? 'border-texto bg-superficie' : 'border-borda bg-transparent active:bg-destaque-suave'}`}
                >
                  <span className={`text-[13px] leading-snug ${ativo ? 'font-semibold text-texto' : 'text-texto-suave'}`}>{c.rotulo}</span>
                  <span className={`numeros leading-snug font-semibold whitespace-nowrap ${c.cor}`} style={{ fontSize: tamanhoValor }}>{c.texto}</span>
                </button>
              )
            })}
          </div>
        ) : null}
        {comCartoes && socios.length > 1 && !nadaNoMes ? (
          <div className="sem-barra flex items-center gap-2 overflow-x-auto" role="group" aria-label="Quem lançou">
            {socios.map((s) => (
              <Chip compacto key={s.id} ativo={socioId === s.id} onClick={() => setSocioId(socioId === s.id ? null : s.id)}>{primeiroNome(s.nome)}</Chip>
            ))}
          </div>
        ) : null}
      </div>

      {/* A última linha já tem 10px por baixo: o respiro visível no fim fica nos 32px de sempre. */}
      <div className={`px-lado ${rodape && !nadaNoMes ? 'pb-fim' : 'pb-[22px]'}`}>
        {grupos.length === 0 ? (
          nadaNoMes ? vazio(nomeMes(mes, false).toLowerCase()) : (
            <Vazio
              titulo="Nada com esse filtro"
              explicacao="Tire um filtro para ver os outros lançamentos do mês."
              acao={<Botao variante="secundario" onClick={limpar}>Limpar filtros</Botao>}
            />
          )
        ) : (
          <div className="flex flex-col gap-2.5 pt-5">
            {grupos.map((g) => {
              const total = g.itens.reduce((s, l) => s + comSinal(l), 0)
              return (
                <section key={g.chave} aria-label={g.titulo}>
                  <div className="flex items-baseline justify-between gap-3 pb-0.5">
                    <h2 className="text-[13px] font-semibold text-texto-suave">{g.titulo}</h2>
                    <span className="numeros text-[13px] text-texto-suave">{reaisComSinal(total)}</span>
                  </div>
                  <ul>
                    {g.itens.map((l) => (
                      <li key={l.id}>
                        <LinhaLancamento l={l} socios={socios} hoje={hoje} abrir={setAberto} semQuem={escopo === 'meus'} mostrarData={g.agendados} />
                      </li>
                    ))}
                  </ul>
                </section>
              )
            })}
          </div>
        )}
        {rodape && !nadaNoMes ? <div className="pt-4">{rodape}</div> : null}
      </div>
      <EditarLancamento lancamento={aberto} fechar={() => setAberto(null)} />
    </>
  )
}
