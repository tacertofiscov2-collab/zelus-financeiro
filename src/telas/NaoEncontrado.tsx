import { useNavigate } from 'react-router-dom'
import { Layout } from '../componentes/Layout'
import { Botao } from '../componentes/Botao'

export function NaoEncontrado() {
  const navegar = useNavigate()
  return (
    <Layout abas={false}>
      <div className="flex flex-col gap-3 px-5 pt-[max(env(safe-area-inset-top),40px)]">
        <h1 className="font-titulo text-[30px] leading-tight">Página não encontrada</h1>
        <p className="text-texto-suave">O endereço pode ter mudado ou estar digitado errado.</p>
        <Botao className="mt-6" onClick={() => navegar('/', { replace: true })}>Ir para o início</Botao>
      </div>
    </Layout>
  )
}
