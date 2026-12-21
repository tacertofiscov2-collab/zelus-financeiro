# Estado — Zelus pronto para configuração

- Branch `feat/testes-pesados`. A base publicada segue em `publicado-20dez`. A branch `feat/lapidacao-21dez` não estava disponível localmente nem no GitHub.
- Cadastro com e-mail e senha abre o app vazio. O primeiro acesso cria a empresa Zelus Planejados ou usa o convite. O identificador antes do @ vira o nome inicial, editável em Ajustes.
- A empresa aceita duas pessoas. A migração 004 encerra o convite ao preencher a segunda vaga e bloqueia novas entradas pelo código antigo.
- Folha de instalação no primeiro acesso e em Ajustes. Lembrete com horário de Brasília e entrega via Web Push.
- Sem dados de demonstração. Conta, permissões e entrega de notificações no Supabase dependem da configuração abaixo.
- Evidências em `entrega/prints/v4`. A conferência anterior à troca de cadastro continua em `entrega/simulacao`.

## Ativar no Supabase e na Vercel

1. No Supabase, em **Authentication → Sign In / Providers → Email**, desative **Confirm email** e mantenha o cadastro por e-mail habilitado.
2. Aplique `supabase/migracao-004-lembretes.sql` no SQL Editor do projeto com a migração 003 já aplicada.
   Se a versão anterior da 004 já estiver aplicada, execute em uma transação somente o trecho entre o comentário “Preserva o código encerrado” e `create table public.push_inscricoes`.
3. Em um terminal privado, gere um par com `npx web-push@3.6.7 generate-vapid-keys --json` e um token com `openssl rand -hex 32`. Guarde os valores fora do Git.
4. Em **Edge Functions → Secrets**, salve a chave pública em `VAPID_PUBLIC_KEY`, a privada em `VAPID_PRIVATE_KEY`, um contato real no formato `mailto:email@dominio` em `VAPID_SUBJECT` e o token em `LEMBRETES_CRON_TOKEN`.
5. Na raiz, execute `supabase functions deploy enviar-lembretes --project-ref mlcpkknhrntmndmvvrgj --no-verify-jwt`. A função autentica o cron pelo token próprio. O Supabase injeta `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`.
6. No **Vault** do Supabase, crie `lembretes_url` com `https://mlcpkknhrntmndmvvrgj.supabase.co/functions/v1/enviar-lembretes` e `lembretes_cron_token` com o mesmo token do passo 4. Execute `supabase/agendar-lembretes.sql`. Confira o job `zelus-enviar-lembretes` em **Integrations → Cron**.
7. Na Vercel, configure `VITE_VAPID_PUBLIC_KEY` com a mesma chave pública e gere um novo build quando for publicar. Mantenha as variáveis públicas do Supabase. A troca do par VAPID pode exigir reativar as inscrições.
8. Abra a implantação por HTTPS, entre e ligue **Ajustes → Lembrete**. Autorize as notificações e teste um horário próximo. No iPhone, instale pelo Safari e abra pelo ícone. Confira o envio nos logs da função e o toque no aviso.

## Testes e operação

- Horário padrão 18:00 em São Paulo. O cron roda em intervalos de 15 minutos e reserva um envio diário por pessoa no aparelho ativo mais recente. Falhas ficam nos logs da função, sem novo envio no mesmo dia. HTTP 404/410 remove a inscrição expirada.
- `supabase/teste-lembretes.sql` cobre vencimentos, isolamento e repetição em banco de teste. O cron e a entrega a aparelhos reais precisam ser verificados após a ativação.
- O ambiente sem Supabase usa armazenamento local. A entrega de Web Push depende do backend. A conferência de interface recria contas locais de teste.
