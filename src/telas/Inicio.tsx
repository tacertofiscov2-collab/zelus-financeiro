import { Layout } from '../componentes/Layout'
import { Botao } from '../componentes/Botao'
import { APP } from '../dados/app'

// Tela inicial de exemplo. Substituir pela primeira tela do fluxo principal do BRIEF.md.
export function Inicio() {
  return (
    <Layout>
      <div className="flex flex-col gap-6 pt-10">
        <h1 className="text-3xl font-semibold leading-tight tracking-tight text-balance">{APP.promessa}</h1>
        <p className="text-texto-suave">Troque este texto pela explicação do que a pessoa consegue fazer aqui, em uma frase.</p>
        <Botao>Ação principal</Botao>
      </div>
    </Layout>
  )
}
