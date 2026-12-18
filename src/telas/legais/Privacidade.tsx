import { Layout } from '../../componentes/Layout'
import { APP } from '../../dados/app'

// Modelo da skill lancamento (LGPD). Ajustar os trechos marcados com <> aos dados reais do BRIEF.md.
// Não prometer o que o app não faz: apague o que não se aplica.
export function Privacidade() {
  return (
    <Layout>
      <article className="flex flex-col gap-4 pt-6 text-texto [&_h2]:mt-4 [&_h2]:font-semibold [&_p]:text-texto-suave">
        <h1 className="text-2xl font-semibold">Política de Privacidade</h1>
        <p>Última atualização: {APP.atualizadoEm}</p>

        <h2>Quem somos</h2>
        <p>O {APP.nome} é operado por {APP.responsavel}{APP.documento ? `, CNPJ ${APP.documento}` : ''}, {APP.cidade}. Contato para assuntos de privacidade: {APP.contato}.</p>

        <h2>Quais dados coletamos</h2>
        <p>&lt;Liste os dados reais. Ex.: nome e e-mail ao criar conta; os registros que você cadastra.&gt; Também coletamos dados técnicos de uso de forma agregada (páginas acessadas, tipo de aparelho) para medir e melhorar o app. &lt;Se os dados ficam só no aparelho, diga isso aqui.&gt;</p>

        <h2>Para que usamos</h2>
        <p>Para fazer o app funcionar, responder seus contatos e melhorar o serviço. Não vendemos seus dados.</p>

        <h2>Base legal</h2>
        <p>Execução do serviço que você pediu (LGPD, art. 7º, V); consentimento, quando pedido (art. 7º, I); legítimo interesse para métricas agregadas (art. 7º, IX).</p>

        <h2>Com quem compartilhamos</h2>
        <p>Só com fornecedores necessários para o app funcionar, como hospedagem (Vercel) &lt;e banco de dados (Supabase), se houver&gt;, ou quando a lei ou uma ordem judicial exigir.</p>

        <h2>Por quanto tempo guardamos</h2>
        <p>Enquanto sua conta existir ou pelo tempo exigido por lei. Registros de acesso são guardados por 6 meses (Marco Civil da Internet, art. 15).</p>

        <h2>Seus direitos</h2>
        <p>Você pode pedir confirmação de tratamento, acesso, correção, anonimização ou exclusão, portabilidade, informação sobre compartilhamento e revogação do consentimento (LGPD, art. 18). Peça por {APP.contato}. Respondemos em até 15 dias.</p>

        <h2>Segurança</h2>
        <p>Usamos conexão criptografada (HTTPS), controle de acesso aos dados e fornecedores com práticas de segurança reconhecidas. Se houver incidente com risco relevante, avisaremos você e a ANPD.</p>

        <h2>Cookies</h2>
        <p>Não usamos cookies de rastreamento. A medição de visitas é feita sem cookies.</p>

        <h2>Mudanças</h2>
        <p>Se esta política mudar, avisaremos no app e atualizaremos a data acima.</p>
      </article>
    </Layout>
  )
}
