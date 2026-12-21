import { Layout, Voltar } from '../../componentes/Layout'
import { APP } from '../../dados/app'

export function Privacidade() {
  return (
    <Layout abas={false}>
      <Voltar />
      <article className="flex flex-col gap-3 px-lado pt-2 pb-fim [&_h2]:mt-5 [&_h2]:font-semibold [&_p]:text-texto-suave">
        <h1 className="font-titulo text-[30px] leading-tight">Política de Privacidade</h1>
        <p>Última atualização: {APP.atualizadoEm}</p>

        <h2>O que guardamos</h2>
        <p>Guardamos nome, e-mail, lançamentos, clientes e contas fixas na nuvem (Supabase), com uma cópia no aparelho.</p>

        <h2>Quem pode ver</h2>
        <p>Só as pessoas da mesma empresa veem os dados dela no app.</p>

        <h2>Como pedir a exclusão</h2>
        <p>Fale com os responsáveis pela {APP.responsavel}{APP.contato && <> pelo e-mail <a className="underline" href={`mailto:${APP.contato}`}>{APP.contato}</a></>}.</p>
      </article>
    </Layout>
  )
}
