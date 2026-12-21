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
# Estado — 21/12/2026

## Publicação e revisão
- Produção continua em https://zelus-financeiro-pi.vercel.app no deploy de 20/12 `dpl_BdKsyCdujizgDQnwHZrHfShpt16k`.
- Base publicada em `publicado-20dez` (`bb8a711`). A `main` de 18/12 está desatualizada.
- Rodada em `feat/lapidacao-21dez`, para revisão do Claude. Sem merge nem publicação pelo Codex.

## Pronto na branch
- Histórico, lançamentos da Empresa, projeção e detalhe de cliente com valor isolado, atraso ou pendência de hoje no detalhe e espaçamento uniforme (031).
- Folhas e teclados acompanham a área visível, com teclas de 44px ou mais. Ajustados os formulários e as rolagens curtas (032).
- Saldo inicial no Começar e em Empresa → Caixa hoje → Caixa. Ajustes sem Caixa e sem atalho por URL (030).
- Privacidade informa o Supabase, a cópia no aparelho e o acesso da empresa. Falta o e-mail em `APP.contato`. Até lá a orientação é procurar os responsáveis pela Zelus Planejados (033).

## Conferência e dados simulados
- Typecheck, 71 testes e build passaram. O Vite avisa que há um pacote acima de 500 kB.
- Chromium e WebKit passaram nas cinco dimensões, com 2.321 verificações sem erros e 165 capturas revisadas por motor.
- `ferramentas/conferir3.py` usa o repositório local para Paulo e Lucas e a empresa fictícia para o exemplo. Prints em `entrega/prints/v5` e `v5-webkit`.
- Exemplo em 21/12 com caixa de R$ 14.830,00. Até 20/01 entram R$ 15.700,00 e saem R$ 10.220,00. Projeção de R$ 20.310,00.
- Sem alteração nem gravação no Supabase nesta rodada. A última migração aplicada foi a 003 em 20/12, com 67 casos SQL conferidos pelo Claude.
- Para apagar de novo depois de um `conferir3_sb.py`: `delete from public.empresas where id in (select empresa_id from public.socios where usuario_id in (select id from auth.users where email like '%@zelus.test')); delete from auth.users where email like '%@zelus.test';`

## Limites e próximos passos
- Envio da branch e abertura do PR pendentes de acesso de escrita no GitHub (erro 403 no teste de envio).
- Sem uso offline ou recuperação de senha por e-mail (012). O iPhone pode manter a versão antiga até fechar e reabrir o app.
- WebKit no computador não reproduziu a barra do Safari físico. Conferir o saldo inicial no iPhone do Fernando após a revisão.
- Claude revisa o PR, publica e segue para `PROMPT-CODEX-2-testes.md`. Preferências visuais pendentes em `SUGESTOES.md`.
