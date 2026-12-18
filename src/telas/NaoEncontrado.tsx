import { Link } from 'react-router-dom'
import { Layout } from '../componentes/Layout'

export function NaoEncontrado() {
  return (
    <Layout>
      <div className="flex flex-col gap-3 pt-10">
        <h1 className="text-2xl font-semibold">Página não encontrada</h1>
        <p className="text-texto-suave">O endereço pode ter mudado ou estar digitado errado.</p>
        <Link to="/" className="min-h-11 font-medium text-destaque underline underline-offset-4">Voltar ao início</Link>
      </div>
    </Layout>
  )
}
