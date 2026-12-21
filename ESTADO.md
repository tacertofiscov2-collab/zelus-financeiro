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
