# Tarefa para o Codex: caça a bugs do Zelus Financeiro (testes pesados)

Use a skill $economia. Esforço: alto. Esta tarefa é longa de propósito: pode deixar as simulações rodando.

## Antes de começar
- Você está no repositório `zelus-financeiro`, num ambiente na nuvem. Parta do `main` (se o PR da lapidação ainda não entrou, parta da branch `feat/lapidacao`) e crie a branch `feat/testes-pesados`. No fim, abra o PR, sem merge. Não publique: o Claude revisa e publica.
- Leia ESTADO.md, MAPA.md e DECISOES.md. Os scripts Playwright de `ferramentas/` estão liberados (Chromium e WebKit), como na rodada anterior.
- A parte 3 precisa de internet para o app publicado e o Supabase. Se o ambiente não tiver, faça as partes 1, 2 e 4 e avise no relatório.

## Objetivo
Achar e corrigir bugs simulando gente de verdade usando o app por muito tempo, sem mudar o visual nem as regras.

## O que fazer

### 1. Regras com dados aleatórios (vitest)
Use semente fixa e repetível, sem biblioteca nova. Gere centenas de empresas com lançamentos, previstos, contas fixas, funcionários, clientes e meta. Inclua datas na virada do mês e do ano, nos dias 29, 30 e 31 e em fevereiro de 2028 (ano bissexto). Confira o que sempre tem que valer, calculando de outro jeito (não use a mesma função para conferir):
- caixa = saldo inicial + o que já aconteceu desde o dia do saldo; previsto e data futura não entram;
- entradas e saídas do mês sem aporte e sem retirada; lucro = entradas − saídas;
- projeção: saldo final = caixa + a receber − a pagar; conta fixa paga ou pulada não aparece de novo e nunca entra duas vezes no mesmo mês;
- meta: o que falta nunca é negativo; batida quando entrou ≥ valor; por mês × meses que faltam ≥ o que falta;
- clientes: somando todos os clientes e o que está sem cliente, dá o total de entradas e de saídas que já aconteceram;
- funcionário desligado não lança no mês seguinte; trocar o salário não muda os meses que já passaram.
No repositório local, confira também: quem não lançou não altera nem exclui; cliente de outra empresa é recusado; meta inválida é recusada; desfazer uma exclusão devolve o mesmo lançamento.

### 2. Simulação longa na interface (`ferramentas/simular_uso.py`, modo local)
Duas pessoas (Paulo e Lucas, entrando e saindo) fazem ações aleatórias e válidas:
- lançar entrada e saída, com e sem cliente, com data passada e futura;
- editar, excluir e desfazer;
- importar extrato com linhas pessoais;
- contas fixas e funcionários: criar, editar, pagar, pular e desligar;
- meta: criar, trocar e tirar;
- clientes: criar, renomear e concluir;
- trocar de mês, recarregar a página no meio de uma ação e voltar pelo navegador.

Opções na linha de comando: `--semente`, `--minutos`, `--motor chromium|webkit` e `--altura`.

Depois de cada ação, confira: nenhum erro no console nem exceção na página, nada cortado, sem rolagem lateral, nenhum botão por cima do teclado, e o toque levou à tela certa.

A cada 10 ações, leia os dados do localStorage e refaça as contas em Python, sem usar o código do app. Os números da tela têm que bater: Caixa hoje, Lucro do mês, A receber e A pagar dos próximos 30 dias, quanto entrou da meta, lucro de cada cliente e total das contas fixas.

Relógio: rode também com a data do navegador fixada (`page.clock`) em 31/12, 28/02, 29/02/2028 e no dia 31 de um mês de 31 dias, avançando os dias durante a simulação (contas fixas que vencem, virada de mês da meta).

Deixe rodar pelo menos 60 minutos no total, metade em WebKit, com 5 sementes ou mais, alternando as alturas 375x548, 375x677, 390x844 e 1280x800. Guarde os logs em entrega/simulacao/ (semente, ações e cada falha com print).

### 3. Banco de verdade, duas pessoas ao mesmo tempo
Use o app publicado, https://zelus-financeiro-pi.vercel.app, só com e-mails @zelus.test (o Fernando já liberou). Abra dois navegadores ao mesmo tempo e confira:
- os dois lançam ao mesmo tempo, e o lançamento de um aparece sozinho no outro (em até 5 segundos);
- os dois marcam a mesma conta fixa como paga ao mesmo tempo: entra uma só, e o outro vê "Esta conta já foi lançada neste mês";
- um renomeia o cliente enquanto o outro lança com ele;
- a internet cai no meio de uma gravação (`context.set_offline`): aparece "Sem internet. Não foi salvo." e a tela volta como estava; quando a internet volta, tudo segue;
- fechar e abrir de novo logo depois de gravar: o que foi gravado continua lá;
- quem não lançou tenta alterar o lançamento do outro: o app recusa.

Não apague as contas de teste (você não tem acesso ao banco). Liste no relatório os e-mails usados; o Claude apaga.

### 4. Cada bug achado
- Primeiro escreva um teste que falha; depois corrija com a menor mudança possível e rode de novo.
- Registre em `BUGS.md`: como reproduzir, gravidade (alta: dinheiro ou dado errado ou perdido; média: fluxo quebrado; baixa: visual), se foi corrigido e qual teste cobre.
- Não mude visual, texto ou regra para "melhorar": o que não for bug vai para SUGESTOES.md.

## Restrições
- Mesmas da rodada anterior: não mudar o que não foi pedido; toda gravação passa por `gravando`; nunca escrever "sócio" no app.
- Sem mudança no banco. Se um bug precisar dela, escreva a migração em supabase/, com o caso novo em teste-regras.sql, e não aplique: o Claude aplica.
- Nenhuma biblioteca nova sem necessidade. Se precisar, só como devDependency, registrada em DECISOES.md.

## Pronto quando
- `npm run typecheck`, `npm run test` e `npm run build` passam (cole o fim das saídas); conferir3.py passa em Chromium e em WebKit.
- A simulação rodou 60 minutos ou mais (logs em entrega/simulacao/), e a última passada de cada semente terminou sem falha.
- BUGS.md tem todos os bugs achados e o estado de cada um; os de gravidade alta e média estão corrigidos, cada um com o seu teste.
- ESTADO.md atualizado, commits na branch feat/testes-pesados e o PR aberto para o main (sem merge).
- Relatório final curto, em português: quantos bugs, quais foram corrigidos, o que ficou e os e-mails de teste usados.
