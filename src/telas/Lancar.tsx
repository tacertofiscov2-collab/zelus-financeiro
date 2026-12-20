import { useSearchParams } from 'react-router-dom'
import { Layout } from '../componentes/Layout'
import { EditorLancamento, type ValoresLancamento } from '../componentes/EditorLancamento'
import { rotuloLancar } from '../dados/rotulos'
import { Avatar } from '../componentes/Basicos'
import { useAviso } from '../componentes/Avisos'
import { useLoja } from '../estado/Loja'
import { hoje, dataCurta } from '../dados/datas'
import { primeiroNome, reais } from '../dados/formatar'

// Tela inicial: abriu, digitou, lançou. Tudo sai no nome de quem está logado.
export function Lancar() {
  const { eu, socios, exemplo, lancar, remover } = useLoja()
  const aviso = useAviso()
  const [params] = useSearchParams()

  const confirmar = async (v: ValoresLancamento) => {
    const previsto = v.data > hoje()
    const feitos = await lancar([{ ...v, previsto, origem: 'manual' }])
    if (!feitos) throw new Error('não salvou')
    const texto = previsto
      ? `${reais(v.valor)} ${v.tipo === 'entrada' ? 'a receber' : 'a pagar'} em ${dataCurta(v.data)}`
      : `${v.tipo === 'entrada' ? 'Entrada' : 'Saída'} de ${reais(v.valor)} lançada`
    aviso(texto, { rotulo: 'Desfazer', fazer: () => void remover(feitos[0].id) })
  }

  return (
    <Layout>
      <EditorLancamento
        limparDepois
        abrirDataAoIniciar={params.get('data') === 'futura'}
        rotuloBotao={rotuloLancar}
        aoConfirmar={confirmar}
        topo={
          <div className="mt-[env(safe-area-inset-top)] flex h-14 shrink-0 items-center justify-between px-5 [@media(max-height:600px)]:h-12">
            <div className="flex items-center gap-2.5">
              <img src="/marca/z.svg" alt="Zelus" className="h-7 w-auto" />
              {exemplo ? <span className="rounded-full bg-destaque-suave px-2.5 py-1 text-[12px] font-semibold text-texto-suave">Exemplo</span> : null}
            </div>
            <div className="flex items-center gap-2" aria-label={`Lançando como ${eu?.nome ?? ''}`}>
              <Avatar socio={eu ?? undefined} socios={socios} tamanho={30} />
              <span className="text-[15px] font-medium">{primeiroNome(eu?.nome ?? '')}</span>
            </div>
          </div>
        }
      />
    </Layout>
  )
}
