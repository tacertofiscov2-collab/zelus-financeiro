# acervo-base

Template dos projetos do acervo. Todo MVP novo nasce daqui (botão **Use this template** no GitHub).

## Ao criar um projeto novo
1. Preencher `BRIEF.md` (skill ficha-mvp) e `src/dados/app.ts`.
2. Preencher o topo do `AGENTS.md` e do `CLAUDE.md` (o que é, porte).
3. Trocar a cor de destaque e a fonte em `src/estilo/tokens.css`, os ícones em `public/icons/`, `public/favicon.svg` e `public/og.png`.
4. Revisar `src/telas/legais/` com os dados reais.
5. Ligar o deploy (o plano grátis da Vercel não liga repositório privado de organização; o `.github/workflows/deploy.yml` publica pelo GitHub Actions):
   - Criar o projeto na Vercel (sem ligar ao Git) e copiar o Project ID (Settings → General).
   - No repositório: Settings → Secrets and variables → Actions → aba Variables → `VERCEL_PROJECT_ID`; e os segredos `VERCEL_TOKEN` e `VERCEL_ORG_ID` (no GitHub Free, segredo da organização não chega a repositório privado: cadastrar no repositório).
   - Sem essas chaves o deploy é pulado sem falhar. Com elas: branch/PR → preview com link no PR; main → produção.

## Comandos
- `npm install` · `npm run dev` · `npm run typecheck` · `npm run test` · `npm run build` · `npm run mapa`

## Já vem pronto
Stack padrão, tokens do visual, componentes base com estados, rotas, PWA instalável, páginas de privacidade e termos (LGPD), Vercel Analytics, formatação pt-BR com testes, CI no GitHub, deploy na Vercel pelo GitHub Actions, mapas e documentos de trabalho para o Claude e o Codex.
