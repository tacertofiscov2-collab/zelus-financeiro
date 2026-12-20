---
name: mvp
description: "Use ao construir um MVP de app/web app a partir de um BRIEF.md e de referências (telas do Mobbin ou prints em referencias/). Segue o fluxo e a estrutura das referências, corta o que não é essencial para o fluxo principal e troca a identidade visual para não copiar. Entrega mobile-first, funcionando de ponta a ponta e conferido no navegador. Não use para refatorar projetos em produção."
---

# Skill MVP — referência adaptada, enxuta e funcionando

Objetivo: um MVP **testável com clientes reais em poucos dias**, que pareça produto de verdade. Prioridades, nesta ordem:
1. O fluxo principal funciona de ponta a ponta.
2. Segue padrões já provados (as referências), sem copiar.
3. Só tem o necessário para validar a ideia.
4. É fácil de corrigir depois.

Nunca pare para perguntar. Na dúvida, escolha a opção mais simples, registre em `DECISOES.md` e siga.

---

## ETAPA 1 — Entrada

1. Leia `BRIEF.md` na raiz. Se não existir, crie a partir da descrição do usuário (formato no final).
2. Reúna as referências:
   - Prints/imagens em `referencias/` (prioridade máxima — o usuário escolheu).
   - Se não houver prints suficientes, busque no **Mobbin** (plugin/MCP) fluxos e telas equivalentes ao fluxo do BRIEF.
   - **Mobbin é conta compartilhada: SOMENTE pesquisar.** Nunca criar coleções, salvar, curtir ou comentar.
3. Escolha **1 referência principal por fluxo** (no máximo 2 apps). Misturar muitos apps gera Frankenstein.

---

## ETAPA 2 — Desmontar a referência em 4 camadas

Para cada tela de referência, classifique os elementos nestas camadas e aplique a regra:

| Camada | O que é | Regra |
|---|---|---|
| **A. Fluxo e estrutura** | ordem das telas, passos, hierarquia, layout (onde fica título, ação principal, conteúdo, navegação), proporções | **MANTER** (~80–90% fiel). É o que foi testado e funciona. |
| **B. Padrões de interação** | como se faz upload, como aparece progresso, como o resultado é mostrado, confirmações, estados vazios/erro | **MANTER** o padrão, adaptar ao contexto. |
| **C. Identidade visual** | cores, tipografia, ilustrações, ícones, logos, fotos, tom dos textos, microcópia, nomes | **TROCAR TUDO** pela identidade própria (tokens da Etapa 4). Nunca reutilizar assets, textos ou marca. |
| **D. Funcionalidades** | recursos, abas, configurações, filtros, telas extras | **CORTAR** o que não é necessário para o fluxo principal do MVP. |

### Regras de corte (camada D)
- Mantenha só o que o usuário precisa para completar o fluxo principal e perceber o valor.
- Corte: login (se não for essencial), perfil, configurações, notificações, onboarding longo, filtros avançados, histórico, compartilhamento, temas, multi-idioma, admin, pagamentos integrados (use botão para WhatsApp/link de Pix).
- Ao cortar uma tela do meio do fluxo, **funda** o essencial dela na tela anterior ou seguinte — o fluxo não pode quebrar.
- O número de telas vem do `BRIEF.md` e do porte do projeto; não há limite fixo. Cada tela precisa justificar por que não cabe em outra.
- Tudo cortado vai para `PROXIMOS-PASSOS.md` com 1 linha de motivo.

### Tabela obrigatória
Crie `referencias/ADAPTACAO.md` com, para cada tela do MVP, um título "Tela: [nome no MVP] ← referência: [app / tela]" seguido de uma tabela com as colunas: Elemento | Decisão (Manter / Simplificar / Cortar / Trocar) | Motivo.

---

## ETAPA 3 — Teste do equilíbrio (nem cópia, nem perda)

Antes de construir, e de novo na entrega, faça o **teste lado a lado** com a referência:
- **Parecido demais?** Se alguém pudesse confundir com o app original (mesmas cores, mesmas ilustrações, mesmos textos, mesmo logo/estilo de ícone), **mude a camada C**.
- **Diferente demais?** Se a estrutura/fluxo mudou a ponto de perder o que funcionava (ação principal escondida, ordem dos passos trocada, hierarquia confusa), **volte para a camada A da referência**.
- Meta: "reconhece o padrão, não reconhece o app".

---

## ETAPA 4 — Identidade própria (camada C)

Defina em `src/estilo/tokens.css` antes de qualquer tela:
- **Cores:** 1 cor de destaque própria (diferente da principal da referência) + neutros. Fundo claro, contraste AA.
- **Tipografia:** 1 família com personalidade e boa leitura (ex.: Manrope, Geist, Inter, DM Sans), no máximo 2 pesos; corpo ≥ 16px no celular.
- **Espaçamento:** base 4/8px; raio de borda consistente.
- **Ícones:** uma única biblioteca de linha (ex.: Lucide), tamanho fixo.
- **Textos:** português do Brasil, linguagem simples para leigo, frases curtas, botões com verbo ("Enviar conta", "Ver resultado"). Nada de lorem ipsum.

Evite o visual "feito por IA":
- gradiente roxo/azul, glassmorphism, neon, sombras pesadas;
- emoji no lugar de ícone; hero centralizado com 3 cards genéricos;
- cards dentro de cards, badges em excesso, bordas e sombras em tudo;
- textos de marketing vazios ("Bem-vindo à plataforma", "Revolucione sua vida");
- animação chamativa sem função.

---

## ETAPA 5 — Stack padrão (não trocar sem motivo forte)

- **Vite + React + TypeScript + Tailwind CSS**, PWA instalável, **mobile-first**.
- Framer Motion só para transição entre telas.
- **Supabase** (banco, storage, auth) apenas se precisar guardar dados; senão, estado local.
- IA sempre via função de servidor (Edge Function/serverless). **Nunca** chave de API no front. Prompts em `src/ia/prompts/`.
- Integrações difíceis (governo, bancos, sites sem API): simule com dados realistas e marque `// MOCK:`.
- Deploy: Sites (se disponível) ou Vercel. Variáveis documentadas em `.env.example`.
- Dependências mínimas. Antes de usar uma biblioteca, confira a versão no `package.json` e a documentação atual (Context7, se estiver ligado).

---

## ETAPA 6 — Construção em blocos pequenos

0. Projeto novo nasce do template **acervosia/acervo-base** (Use this template no GitHub). Ele já traz tokens em src/estilo, componentes base com estados, rotas, PWA, páginas de privacidade e termos, CI e os documentos BRIEF.md, MAPA.md, ESTADO.md, DECISOES.md, PROXIMOS-PASSOS.md e REVISAO.md. Não recrie o que já existe: preencha.

1. `PLAN.md` (máx. 1 página): fluxo, telas, dados, o que é mock.
2. `MAPA.md` na raiz: cada pasta/arquivo importante com 1 linha de explicação (para qualquer IA ir direto ao ponto). Atualize sempre.
3. Estrutura: `src/telas/`, `src/componentes/`, `src/ia/`, `src/dados/`, `src/estilo/`. Arquivos pequenos (< 200 linhas), nomes em português.
4. Ordem: tokens → componentes base (botão, campo, card, aviso) → telas do fluxo com todos os estados → lógica/IA central → polimento.
5. Toda tela com estados: vazio, carregando, erro (mensagem humana + ação) e sucesso. Área de toque ≥ 44px, foco visível.

---

## ETAPA 7 — Autoconferência obrigatória

Rode o app e confira no navegador embutido:
- [ ] **390px** e **1280px**: nada cortado, nada vazando, sem scroll horizontal.
- [ ] Fluxo principal de ponta a ponta sem erro no console.
- [ ] Todos os estados aparecem e estão bonitos.
- [ ] Teste lado a lado (Etapa 3) aprovado para cada tela.
- [ ] Português correto, sem placeholder esquecido.
- [ ] `npm run build` sem erros; nenhum segredo no front/repositório.

Salve prints das telas em `entrega/prints/` e corrija tudo antes de entregar.

---

## ETAPA 8 — Entrega (relatório curto)

0. Branch enviada ao GitHub e PR aberto, sem merge. Nunca termine com commit só no PC.
1. O que foi construído (fluxo e telas), link do PR e link do preview.
2. Referências usadas e o que foi mantido, cortado e trocado (resumo do `ADAPTACAO.md`).
3. O que é MOCK e o que é real.
4. Decisões tomadas sozinho (`DECISOES.md`).
5. Próximos passos para validar com clientes.

---

## Formato do BRIEF.md

O BRIEF.md deve ter estas seções, nesta ordem:

1. `# [Nome da ideia]`
2. `## Problema`
3. `## Quem usa (e quem paga)`
4. `## Fluxo principal (passo a passo)`
5. `## Telas`
6. `## O que a IA faz`
7. `## Dados/integrações (marcar o que pode ser mock)`
8. `## Fora do escopo`
9. `## Referências (apps/telas do Mobbin ou prints em referencias/)`
10. `## Como vamos validar (meta de teste com clientes)`
