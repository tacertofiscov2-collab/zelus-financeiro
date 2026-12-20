# Tarefa para o Codex: lapidar o Zelus Financeiro (rodada de 21/12)

Use a skill $economia. Esforço: alto.

## Antes de começar
- Você está no repositório `zelus-financeiro`, num ambiente na nuvem. O `main` tem exatamente o que está publicado em 20/12. Rode `npm ci` se o ambiente ainda não rodou. Leia AGENTS.md, CLAUDE.md, ESTADO.md, MAPA.md e DECISOES.md; depois abra só os arquivos da tarefa.
- Git: crie a branch `feat/lapidacao` a partir do `main` e trabalhe nela, com commits pequenos. No fim, abra o PR para o `main`, sem merge. Não publique: o Claude revisa o PR e publica (ele tem acesso à Vercel e ao banco).
- Os 3 prints do Fernando estão em `referencias/prints-20dez-noite/` (01-historico.jpg, 02-saldo-inicial.jpg, 03-ajustes.jpg). São do iPhone dele no Safari: a área visível é de 375x677 (com a barra do Safari embaixo).
- Neste projeto, a conferência é feita pelos scripts Playwright de `ferramentas/` (conferir3.py). A regra "nada de Playwright" do AGENTS.md não vale para eles. Se faltar, instale com `pip install playwright` e `python -m playwright install --with-deps chromium webkit`. O caminho `/usr/bin/google-chrome` do conferir3.py só existe no computador do Claude: use o Chromium do Playwright quando ele não existir, e acrescente a opção `--webkit` para rodar no motor do Safari. Para rodar: `npm run build && npx vite preview --port 4173` e, em outro terminal, `python ferramentas/conferir3.py http://localhost:4173 entrega/prints/v5`.

## Objetivo
Deixar o app mais limpo e sem bug no iPhone, em 4 frentes.

### 1. Listas de lançamentos mais limpas (print 01)
Problema: na direita de cada linha, o valor e o "A pagar"/"A receber" ficam empilhados e tudo parece emendado. O Fernando quer bem mais limpo e fácil de entender.
Padrão dos apps de banco no Mobbin (Rocket Money, Plum): o valor fica sozinho à direita, e a situação vai para a segunda linha, à esquerda.
- Coluna da direita: só o valor, numa linha, alinhado com o título. Sai tudo o que fica embaixo do valor (etiqueta, pílula).
- A situação vai para o começo da segunda linha, e só quando acrescenta informação:
  - "Atrasado" ou "Atrasada" (a data passou e ainda não foi pago ou recebido): primeira palavra da segunda linha, na cor de atrasado, sem pílula.
  - Em "Agendados" (Histórico) e em "Próximos 30 dias" não aparece "A pagar"/"A receber": o grupo e o sinal e a cor do valor já dizem isso.
  - Previsto com a data de hoje, no grupo "Hoje": "A pagar" ou "A receber" no começo da segunda linha.
- Segunda linha numa linha só (com reticências quando não couber), nesta ordem: situação · data (só onde não há cabeçalho do dia: Agendados, Próximos 30 dias, detalhe do cliente) · categoria · cliente · Fixa · pessoa (só na Empresa). Nada repete o título. "Sem cliente" continua quando não há mais nada para mostrar.
- O respiro é igual entre as linhas e entre os grupos. Os títulos dos grupos ficam como estão (13px, suaves, com o total).
- Vale para todas as listas que usam LinhaLancamento e LinhaOcorrencia: Histórico, Empresa → Lançamentos do mês, Próximos 30 dias e detalhe do cliente. Confira também se Revisar extrato, Clientes, Funcionários e Contas fixas seguem o mesmo padrão (valor sozinho à direita).
- As cores ficam como estão: entrada verde com +, saída vermelha com −.

### 2. Bug do teclado no Safari do iPhone (print 02)
Problema: na folha "Saldo inicial", o botão Salvar cobre a última linha do teclado (vírgula, 0, 000). As conferências passaram porque rodaram só no Chromium. Causa provável: os tamanhos usam `dvh` (EntradaValor, EditorLancamento, Folha com `max-h-[92dvh]`), e, no Safari do iPhone com a barra embaixo, o `dvh` não é a área que a pessoa vê.
- Tire o `dvh` do tamanho das folhas e dos teclados. Use a altura visível de verdade: uma variável CSS (ex.: `--altura-visivel`) atualizada por `window.visualViewport` (eventos resize e scroll), com `innerHeight` como reserva. A folha não passa dessa altura.
- O teclado ocupa o espaço que sobra (flex, `min-h-0`, linhas que encolhem), com teclas de no mínimo 44px. Se faltar espaço, diminua primeiro o número grande e os respiros. Se mesmo assim não couber, a folha rola de verdade. Botão por cima do teclado, nunca (DECISOES 020).
- Vale para todos os teclados: Lançar, Editar lançamento, Saldo inicial, Meta, valor de conta fixa e de funcionário, Marcar como pago e caixa do Começar.
- Teste em WebKit e Chromium nas alturas 375x548, 375x630, 375x677, 390x844 e 1280x800. Se o WebKit do computador não reproduzir o bug, a correção vale assim mesmo.

### 3. Saldo inicial sai de Ajustes (print 03)
O Fernando achou sem sentido o grupo "Caixa" em Ajustes. Nos apps parecidos (YNAB, Quicken, Cleo), o saldo de partida fica na própria conta, junto do saldo, e não nos ajustes.
- Tire o grupo "Caixa" de Ajustes, junto com o `?saldo` que abria a folha por lá (nenhum lugar usa).
- O saldo inicial fica só em Empresa → Caixa (a linha "Saldo inicial", que já abre a mesma folha) e no Começar. Confira o caminho: Empresa → Caixa hoje → Caixa → Saldo inicial.
- Registre em DECISOES.md (030) e ajuste o conferir3.py.

### 4. Pente fino
- Passe por todas as telas e folhas nas 5 alturas, em Chromium e em WebKit, com a conta de exemplo e com uma conta nova vazia: os dois lados (Paulo e Lucas), com e sem cliente, com e sem meta, uma e duas pessoas. Procure texto cortado, coisa por cima de coisa, tela que rola "só um pouquinho", toque que leva ao lugar errado, número errado e erro no console.
- Corrija o que for defeito: bug, sobreposição, corte, diferença entre telas parecidas. Melhoria de gosto que ninguém pediu, não aplique: escreva em `SUGESTOES.md` (uma linha cada, com a tela) para o Fernando decidir.
- Privacidade (está errada): o texto diz que os dados ficam no aparelho, mas hoje ficam no banco (Supabase, na nuvem). Reescreva curto e verdadeiro: o que é guardado (nome, e-mail, lançamentos, clientes, contas fixas), onde (Supabase), quem vê (só as pessoas da mesma empresa) e como pedir para apagar (o contato de src/dados/app.ts). Sem juridiquês e sem inventar o que não sabe.

## Restrições
- Não mude tela, texto ou regra fora destes 4 itens. O que o Fernando contou como contexto não vira texto na tela.
- Sem mudança no banco nesta rodada. Se aparecer a necessidade, escreva a migração em supabase/, não aplique e avise.
- Toda correção vale para as telas parecidas.
- Toda gravação passa por `gravando` na Loja. Nunca escrever "sócio" no app. Nenhuma biblioteca nova.
- Espaços, cores e fontes de src/estilo/tokens.css, como estão.

## Pronto quando
- `npm run typecheck`, `npm run test` e `npm run build` passam (cole o fim da saída de cada um).
- conferir3.py passa sem erro em Chromium e em WebKit, nas 5 alturas (cole o resumo: número de verificações e "sem erros"). Acrescente as checagens novas: valor sozinho à direita (nada embaixo dele), "Atrasado" na segunda linha, nenhum "A pagar" em Agendados, teclado sem sobreposição em todas as folhas e no Lançar, Ajustes sem Caixa.
- Prints novos em entrega/prints/v5 (Chromium) e entrega/prints/v5-webkit, incluindo Histórico, Próximos 30 dias, detalhe do cliente, Saldo inicial, Lançar e Ajustes em 375x677 e 375x548. Você olhou cada um.
- ESTADO.md, DECISOES.md e MAPA.md atualizados, e referencias/lapidacao-21dez.md com as referências abaixo.
- Commits na branch feat/lapidacao e o PR aberto para o main (sem merge), com o resumo e as evidências.
- Relatório final curto, em português: o que mudou e o que foi para SUGESTOES.md.

## Referências do Mobbin (salve em referencias/lapidacao-21dez.md)
- Lista com pendentes: Rocket Money (valor sozinho à direita; "data | Pending" na segunda linha) https://mobbin.com/screens/b3b52962-cc2f-44d3-b7de-2ef95797e0a2 · Plum (grupos "Pending" e "Today"; situação na segunda linha, à esquerda) https://mobbin.com/screens/d64c7e96-a093-427e-a117-0f5c591e9dcc
- Saldo de partida: YNAB, aba Accounts (o saldo fica na conta) https://mobbin.com/screens/9b21c90b-4c58-4986-9d87-271f17b6542c · Quicken (Opening Balance dentro da conta) https://mobbin.com/screens/91bfd85f-a5d1-463c-acda-0f3edd28a576 · Cleo (saldo e "Manage accounts" na própria tela do dinheiro) https://mobbin.com/screens/628a69b6-0842-482e-be0c-51c11601e104
- Decisão: valor sozinho à direita; situação na segunda linha só quando acrescenta; saldo inicial na tela do Caixa, fora de Ajustes. Não copiar: ícone em cada linha, pílulas coloridas, fundo colorido nos grupos.
