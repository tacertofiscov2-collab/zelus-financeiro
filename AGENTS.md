# Zelus Financeiro

As regras gerais do Fernando estão no AGENTS.md global do Codex. Aqui fica só o que é deste projeto.

## O que é
Controle financeiro da Zelus Planejados (marcenaria de 2 sócios que anotavam tudo no papel): obras com sinal e parcelas, gastos, contas, metas e acerto entre sócios. Detalhes no BRIEF.md. Retomar por ESTADO.md e PROXIMOS-PASSOS.md.

## Porte
M — login + banco (Supabase), ~14 telas, 2 usuários, Realtime (critério na skill kit-mvp)

## Comandos
- Instalar: `npm install`
- Rodar: `npm run dev`
- Conferir tudo: `npm run typecheck && npm run test && npm run build`
- Um teste só: `npx vitest run caminho/do/arquivo.test.ts`
- Atualizar o índice do código: `npm run mapa` (gera MAPA_CODIGO.md)

## Deploy
- `.github/workflows/deploy.yml` publica na Vercel: branch/PR → preview (link comentado no PR), main → produção. Não ligar o repositório direto na Vercel.
- Projeto novo: criar o projeto na Vercel e cadastrar no repositório a variável `VERCEL_PROJECT_ID` e os segredos `VERCEL_TOKEN` e `VERCEL_ORG_ID`.
- Sem as chaves o deploy é pulado sem falhar; não mexer no workflow para "consertar" isso.

## Onde está o quê
- Telas: `src/telas/` · Componentes base: `src/componentes/` · IA: `src/ia/` · Dados e regras: `src/dados/` · Visual: `src/estilo/tokens.css`
- Referências de tela: `referencias/` (seguir o padrão, não copiar o visual)
- Soluções reaproveitáveis: `receitas/`

## Ferramentas deste projeto
- <lista escolhida no kit, com quando usar cada uma>

## Revisão
- Antes do merge, revisar contra o BRIEF.md seguindo `REVISAO.md`.

## Regras aprendidas neste projeto
- (erro que aconteceu 2 vezes aqui vira linha aqui)

## Regras deste projeto
- Dinheiro sempre em centavos (inteiro). Cálculos só pelas funções de `src/dominio/` (testadas); tela nunca soma na mão.
- Quase tudo é opcional: nunca travar por falta de dado.
- Design decidido em `src/estilo/tokens.css` e BRIEF.md: não gerar alternativas.
