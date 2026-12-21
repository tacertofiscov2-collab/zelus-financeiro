import { Layout, Voltar } from '../../componentes/Layout'
import { APP } from '../../dados/app'

export function Privacidade() {
  return (
    <Layout abas={false}>
      <Voltar />
      <article className="flex flex-col gap-3 px-lado pt-2 pb-fim [&_h2]:mt-5 [&_h2]:font-semibold [&_p]:text-texto-suave">
        <h1 className="font-titulo text-[30px] leading-tight">Política de Privacidade</h1>
        <p>Última atualização: {APP.atualizadoEm}</p>

        <h2>Quem somos</h2>
        <p>O {APP.nome} é o controle financeiro interno da {APP.responsavel}. Assuntos de privacidade: fale com os responsáveis pela {APP.responsavel}.</p>

        <h2>Quais dados guardamos</h2>
        <p>O e-mail de acesso da empresa, o nome e a função de quem usa o app e os lançamentos que vocês fazem (valor, data, categoria, descrição e quem lançou). Nesta versão de teste, tudo fica guardado no próprio aparelho. Também medimos visitas de forma agregada, sem cookies, para saber se o app está sendo usado.</p>

        <h2>Para que usamos</h2>
        <p>Só para o app funcionar: mostrar o caixa, a projeção e quem lançou o quê. Não vendemos nem compartilhamos os dados para publicidade.</p>

        <h2>Base legal</h2>
        <p>Execução do serviço que vocês pediram (LGPD, art. 7º, V) e legítimo interesse para medir o uso de forma agregada (art. 7º, IX).</p>

        <h2>Com quem compartilhamos</h2>
        <p>Com a hospedagem do app (Vercel) e, quando os dados passarem a ficar na nuvem, com o banco de dados (Supabase). Ou quando a lei ou uma ordem judicial exigir.</p>

        <h2>Por quanto tempo guardamos</h2>
        <p>Enquanto a empresa usar o app. Registros de acesso são guardados por 6 meses (Marco Civil da Internet, art. 15).</p>

        <h2>Direitos</h2>
        <p>Vocês podem pedir acesso, correção, exclusão ou cópia dos dados (LGPD, art. 18) aos responsáveis pela empresa. Respondemos em até 15 dias. A planilha em Ajustes já entrega todos os lançamentos.</p>

        <h2>Segurança</h2>
        <p>Conexão criptografada (HTTPS) e senha guardada só como código, nunca em texto. Se houver incidente com risco relevante, avisaremos vocês e a ANPD.</p>

        <h2>Mudanças</h2>
        <p>Se esta política mudar, avisaremos no app e atualizaremos a data acima.</p>
      </article>
    </Layout>
  )
}
