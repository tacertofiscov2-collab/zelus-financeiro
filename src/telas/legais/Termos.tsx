import { Layout } from '../../componentes/Layout'
import { APP } from '../../dados/app'

// Modelo da skill lancamento. Ajustar os trechos marcados com <> ao produto real.
export function Termos() {
  return (
    <Layout>
      <article className="flex flex-col gap-4 pt-6 text-texto [&_h2]:mt-4 [&_h2]:font-semibold [&_p]:text-texto-suave">
        <h1 className="text-2xl font-semibold">Termos de Uso</h1>
        <p>Última atualização: {APP.atualizadoEm}</p>

        <h2>1. O serviço</h2>
        <p>{APP.nome}: {APP.promessa} Esta é uma versão inicial e pode mudar, ter falhas ou ficar fora do ar.</p>

        <h2>2. Uso permitido</h2>
        <p>Não use o app para nada ilegal, para prejudicar terceiros ou para tentar invadir ou sobrecarregar o sistema.</p>

        <h2>3. Seu conteúdo</h2>
        <p>O que você cadastra continua seu. Você nos autoriza a guardar e processar esse conteúdo apenas para fazer o app funcionar.</p>

        <h2>4. Limites</h2>
        <p>&lt;Se o app dá orientação (fiscal, jurídica, agrícola etc.): as informações são de caráter informativo e não substituem a análise de um profissional para o seu caso.&gt;</p>

        <h2>5. Preço</h2>
        <p>&lt;Gratuito nesta fase / valores e forma de cobrança.&gt;</p>

        <h2>6. Encerramento</h2>
        <p>Você pode parar de usar e pedir a exclusão dos seus dados a qualquer momento. Podemos suspender contas que violem estes termos.</p>

        <h2>7. Contato e foro</h2>
        <p>{APP.contato}. Fica eleito o foro do domicílio do consumidor.</p>
      </article>
    </Layout>
  )
}
