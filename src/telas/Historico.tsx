import { useNavigate } from 'react-router-dom'
import { Layout, Titulo } from '../componentes/Layout'
import { Vazio } from '../componentes/Estados'
import { Botao } from '../componentes/Botao'
import { ListaDoMes } from '../componentes/ListaDoMes'

// Histórico: tudo o que eu lancei, mês a mês (inclusive o que tem data futura). Aqui dá para editar e excluir;
// o da outra pessoa fica na aba Empresa.
export function Historico() {
  const navegar = useNavigate()
  return (
    <Layout>
      <Titulo>Histórico de lançamentos</Titulo>
      <ListaDoMes
        escopo="meus"
        vazio={(mes) => (
          <Vazio
            titulo={`Você não lançou nada em ${mes}`}
            explicacao="Lance pelo teclado ou traga o extrato do banco para não digitar o que já passou."
            acao={<>
              <Botao onClick={() => navegar('/')}>Lançar agora</Botao>
              <Botao variante="secundario" onClick={() => navegar('/importar')}>Importar extrato</Botao>
            </>}
          />
        )}
        rodape={<Botao variante="texto" onClick={() => navegar('/importar')}>Importar extrato do banco</Botao>}
      />
    </Layout>
  )
}
