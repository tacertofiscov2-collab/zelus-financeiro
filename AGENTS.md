# <Nome do projeto>

As regras gerais do Fernando estão no AGENTS.md global do Codex. Aqui fica só o que é deste projeto.

## O que é
<2 linhas: problema e público>. Detalhes no BRIEF.md.

## Porte
<P | M | G> — <motivo em 1 linha> (critério na skill kit-mvp)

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
