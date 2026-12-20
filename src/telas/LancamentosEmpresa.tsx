import { useSearchParams } from 'react-router-dom'
import { Layout, Voltar } from '../componentes/Layout'
import { useLoja } from '../estado/Loja'
import { primeiroNome } from '../dados/formatar'
import { Vazio } from '../componentes/Estados'
import { ListaDoMes } from '../componentes/ListaDoMes'

// Tudo o que as duas pessoas lançaram no mês. Aberto pela aba Empresa.
export function LancamentosEmpresa() {
  const [params] = useSearchParams()
  const { socios } = useLoja()
  const nomes = socios.map((s) => primeiroNome(s.nome)).join(' ou ')
  return (
    <Layout>
      <Voltar para="/empresa" />
      <h1 className="px-lado pt-1 pb-3 font-titulo text-[28px] leading-[1.15]">Lançamentos</h1>
      <ListaDoMes
        escopo="empresa"
        socioInicial={params.get('socio')}
        vazio={(mes) => <Vazio titulo={`Nenhum lançamento em ${mes}`} explicacao={`Quando ${nomes || 'alguém'} lançar, aparece aqui.`} />}
      />
    </Layout>
  )
}
