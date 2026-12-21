# Regras globais do Fernando (valem para todo projeto)

## Jeito de trabalhar
- Responda sempre em português do Brasil, curto e direto. O Fernando não é programador.
- Nunca pare para perguntar no meio da tarefa: escolha a opção mais simples, registre em DECISOES.md e siga.
- O plano vem pronto do Claude (arquiteto): não refaça brainstorm; execute o que a tarefa pede.
- Para MVP novo, use a skill $mvp. Projeto novo nasce do template acervosia/acervo-base.
- O tamanho do projeto (telas, login, banco) vem do BRIEF.md e do porte dele. Não aplique limite fixo de telas.
- Em projeto que já existe (ajuste, correção, nova função), use a skill $economia: leia MAPA.md e ESTADO.md primeiro e abra só os arquivos necessários. Nunca releia o projeto inteiro.

## Organização
- Blocos pequenos: arquivos com menos de 200 linhas, nomes em português, e um MAPA.md na raiz explicando cada pasta/arquivo (sempre atualizado).
- Todo projeto mantém ESTADO.md (máx. 30 linhas: pronto, mock, problemas, próxima tarefa), atualizado no fim de cada tarefa.
- Dados ou integrações simulados: marque com // MOCK:.
- Mudanças cirúrgicas: mexa só nos arquivos da tarefa; não renomeie, reformate ou "melhore" o resto. Nenhuma biblioteca nova sem necessidade.
- Antes de usar uma biblioteca, confira a versão no package.json e a documentação atual dela (Context7, se estiver ligado). Não escreva de memória.

## Git
- Trabalhe em branch (feat/<assunto>), nunca direto no main. Commit pequeno a cada passo que funciona, mensagem em português.
- Não faça merge nem push para o main sem pedido explícito.
- Antes de começar: git status -sb e git pull --ff-only, para partir do que está no GitHub.
- Ao terminar: git push da branch e PR aberto, sem merge. Nunca termine a tarefa com commit só no PC.
- Se o mesmo erro persistir depois de 2 tentativas, volte ao último commit bom e registre o problema no ESTADO.md.

## Antes de entregar (com evidência)
- Rode npm run typecheck, npm run test e npm run build; cole no relatório o comando e o fim da saída de cada um.
- Rode o app e confira em 390px e 1280px no navegador embutido (nada cortado, sem rolagem lateral, console sem erro) e salve prints em entrega/prints/. Nada de Playwright.
- Se existir REVISAO.md, confira a mudança com ele.
- Relatório final curto: o que foi feito, o que é mock, o que falta, e os links do PR e da prévia.

## Segurança
- Nunca coloque chave de API ou senha no front nem no repositório. Use .env e documente em .env.example.

## Visual
- Minimalista, sem cara de feito por IA (sem gradiente roxo, glassmorphism, emoji no lugar de ícone, cards em tudo, texto genérico). Siga src/estilo/tokens.css e as referências do projeto.
- Mobbin é conta compartilhada: SÓ pesquisar. Nunca criar coleção, salvar, curtir ou comentar.
- Prints de referência ficam em referencias/ no projeto. Use os arquivos de lá; não peça para anexar de novo.

## Skills e plugins
- Estas regras vencem qualquer skill de plugin (Superpowers, DesignSystem,
  Vercel, Figma, Mobbin) quando houver conflito.
- Plano e escopo vêm do Claude: não use brainstorming nem writing-plans do
  Superpowers, a não ser que o Fernando peça.
- Use do Superpowers: systematic-debugging em bug difícil e
  verification-before-completion antes de entregar.
- finishing-a-development-branch: só até abrir o PR. Merge nunca.
- Visual: impeccable (DesignSystem) para auditar a tela; Emil Kowalski e
  Hallmark para animação e acabamento. Mobbin só para pesquisar.
- Documentação de biblioteca: Context7, se estiver instalado.

## Regras aprendidas (erro que aconteceu 2 vezes vira linha aqui)
- (vazio)

# Zelus Financeiro

As skills deste repositório ficam em `.agents/skills/mvp/SKILL.md` e `.agents/skills/economia/SKILL.md`. Se a skill não aparecer no seletor, leia o arquivo correspondente diretamente.

## O que é
Financeiro dos dois sócios da Zelus Planejados (marcenaria pequena), que anotavam tudo no papel. Abrir, digitar o valor e lançar; caixa, projeção e quem lançou. Detalhes no BRIEF.md.

## Porte
M — login e banco, 9 telas, 2 fluxos (critério na skill kit-mvp)

## Comandos
- Instalar: `npm install`
- Rodar: `npm run dev`
- Conferir tudo: `npm run typecheck && npm run test && npm run build`
- Um teste só: `npx vitest run caminho/do/arquivo.test.ts`
- Atualizar o índice do código: `npm run mapa` (gera MAPA_CODIGO.md)

## Deploy
- `.github/workflows/deploy.yml` publica na Vercel: branch/PR → preview (link comentado no PR), main → produção. Não ligar o repositório direto na Vercel.
- Projeto na Vercel já existe: `zelus-financeiro` (time acervosia). Ao criar o repositório, cadastrar no repositório a variável `VERCEL_PROJECT_ID` e os segredos `VERCEL_TOKEN` e `VERCEL_ORG_ID`.
- Sem as chaves o deploy é pulado sem falhar; não mexer no workflow para "consertar" isso.

## Onde está o quê
- Telas: `src/telas/` · Componentes: `src/componentes/` · Estado: `src/estado/Loja.tsx` · Regras de dinheiro: `src/dados/contas.ts` · Teclado: `src/dados/teclado.ts` · Extrato: `src/dados/extrato.ts` · Dados: `src/dados/repositorio.ts` · Banco: `supabase/schema.sql` · Visual: `src/estilo/tokens.css`
- Referências de tela: `referencias/` (seguir o padrão, não copiar o visual)
- Soluções reaproveitáveis: `receitas/`

## Ferramentas deste projeto
- Superpowers: executar o plano em tarefas pequenas com verificação.
- Context7: sempre que mexer em Supabase, motion ou react-router.
- Plugin do Supabase: ligar o banco (schema pronto em `supabase/schema.sql`).
- Impeccable: `polish` e `harden` por tela; `audit` antes de lançar.
- Emil: `$mobile-native` e `$review-animations` nas folhas e no teclado.

## Revisão
- Antes do merge, revisar contra o BRIEF.md seguindo `REVISAO.md`.

## Regras aprendidas neste projeto
- (erro que aconteceu 2 vezes aqui vira linha aqui)
