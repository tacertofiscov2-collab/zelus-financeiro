# Decisões

Uma decisão por bloco. Curto.

## 001 — Stack do template
Decisão: Vite + React + TypeScript + Tailwind, PWA, Vercel; dados no aparelho até o MVP precisar de banco (aí Supabase).
Por quê: padrão do acervo (skill stack-padrao); todo projeto igual, o que se aprende em um serve para os outros.

## 002 — Regras e skills no repositório
O Codex na nuvem recebe as regras pelo `AGENTS.md` da raiz e as skills pela pasta `.agents/skills/`. Assim, o projeto funciona sem os arquivos globais do computador. As cópias são independentes e precisam ser atualizadas quando as regras mudarem.

## 003 — Cada sócio com a própria conta (substitui o acesso único da empresa)
Decisão: cada sócio entra com o próprio e-mail e senha. O primeiro cria a empresa e convida o segundo por link/código; a empresa aceita dois sócios. Todos veem os números da empresa; cada um só altera e exclui o que lançou.
Por quê: o Fernando corrigiu o pedido ("cada sócio entra com seu próprio e-mail; um não pode mexer no que o outro lançou"). A regra fica no banco (RLS), não só na tela.

## 004 — Valores em centavos e datas como texto
Decisão: valor inteiro em centavos; data `AAAA-MM-DD` do dia local.
Por quê: conta de dinheiro sem erro de vírgula e sem dia trocado por fuso.

## 005 — Previsto e caixa
Decisão: lançamento com data futura vira previsto (a pagar / a receber) e só entra no caixa quando alguém toca em "Já paguei/Já recebi". Previsto vencido aparece como atrasado. O caixa conta a partir do saldo inicial; lançamento anterior a ele é só histórico (não conta duas vezes quando importam extrato antigo).

## 006 — Banco no Supabase, com cópia no aparelho
Decisão: Supabase (login por e-mail e senha, sem confirmação de e-mail para entrar na hora). O app guarda uma cópia dos dados no aparelho para abrir instantâneo e busca de novo ao voltar para o app; o que o outro sócio lança chega em tempo real. A versão local (`criarRepositorioLocal`) fica para o exemplo e os testes.
Por quê: os dois celulares precisam ver os mesmos números, e o app tem que abrir como uma calculadora.

## 007 — Formulários sem react-hook-form
Decisão: zod para validar e estado simples do React. São só dois formulários curtos (acesso e sócios); a biblioteca não pagaria o peso.

## 008 — Publicação direto na Vercel
Decisão: prévia publicada pelo conector da Vercel (projeto `zelus-financeiro`, time acervosia), sem repositório no GitHub por enquanto. Quando criar o repositório pelo template, ligar o deploy.yml como nos outros projetos.

## 009 — Dados de exemplo
Decisão: empresa fictícia (e-mail `exemplo@zelus.test`, sem senha) aberta pelo botão das boas-vindas ou por /exemplo, recriada a cada vez. Serve para testar sem digitar. Quando o Supabase entrar, o exemplo continua só no aparelho e não toca no banco.

## 010 — Abas Meus e Empresa
Decisão: "Lançamentos" virou "Meus" (só o que eu lancei, editável) e "Resumo" virou "Empresa" (os dois sócios, com a lista completa em /empresa/lancamentos). Lançamento do outro sócio abre só para ver.
Por quê: pedido do Fernando: "cada um tem sua própria visão e uma janela que mostra a empresa".

## 011 — Onde está o banco
Decisão: projeto Supabase `zelus-financeiro` (ref `mlcpkknhrntmndmvvrgj`, São Paulo, plano grátis) na conta fernandofaria1346, organização tacertofisco.v2. Para abrir vaga no plano grátis, o `combinado` antigo dessa conta foi pausado (dá para reativar por até 1 ano). O conector do Supabase nesta conta Claude é de outra conta (acervosia): para mexer no banco, usar o painel pelo Chrome (SQL Editor) ou ligar o conector na conta certa.
Configuração de login: confirmação de e-mail desligada (o sócio entra na hora), Site URL e Redirect URL apontando para https://zelus-financeiro-pi.vercel.app.

## 012 — Sem "Esqueci a senha" por enquanto
Decisão: o botão fica escondido (`APP.recuperarSenhaPorEmail = false`). O e-mail padrão do Supabase só entrega para a equipe do projeto; para os sócios receberem, precisa de um serviço de e-mail próprio (SMTP com domínio). O código da tela /nova-senha já está pronto.

## 013 — Avisos do Security Advisor aceitos
Decisão: os 6 avisos de "SECURITY DEFINER executável" são de propósito: criar_empresa e entrar_na_empresa (só logado), ver_convite (tela do convite antes do login; só devolve nome da empresa e do primeiro sócio para um código válido de empresa com vaga), meu_socio e minha_empresa (só devolvem os ids do próprio usuário). Regras testadas com 20 casos em transação desfeita (ver ESTADO.md).


## 014 — Contas fixas: um registro por conta e por mês
Decisão: tabela `contas_fixas` (sempre saída; nome, valor, categoria, dia, início, fim, "valor muda", "lançar sozinho") e `contas_fixas_meses` com chave (conta, mês) e situação lançada ou pulada. A função `gerar_contas_fixas()` (SECURITY DEFINER, só a empresa de quem chama) roda no banco ao abrir o app e ao voltar para ele: grava o registro do mês primeiro e só lança se gravou. Assim dois celulares abrindo juntos lançam uma vez só, e lançamento apagado ou mês pulado não volta. O dia da geração é o de São Paulo.
Quem faz o quê: só quem cadastrou altera, encerra ou pula o mês; qualquer um dos dois marca como paga (a saída fica no nome de quem marcou, com a data de hoje). Lançado sozinho fica no nome de quem cadastrou. Editar vale dali para a frente; o primeiro mês não muda depois de cadastrada. Encerrar = `fim` no mês atual (este mês ainda vale). Dia 29, 30 ou 31 cai no último dia do mês.
"Começa em": se o dia deste mês já passou, o padrão é o mês que vem (para não lançar de novo o que já foi pago à mão).
Por quê: pedido do Fernando ("o que se repete todo mês não pode precisar ser lançado de novo") sem risco de lançar em dobro.

## 015 — Números da Empresa
Decisão: todas as contas em `src/dados/contas.ts`, puras e testadas. Entradas da Empresa = sem aporte (dinheiro dos donos não é venda); saídas = sem retirada; o lucro compara com as retiradas. Variáveis = Material, Ferragens, Frete e combustível, Mão de obra. Margem com os últimos 3 meses completos que tiveram entrada; ponto de equilíbrio = custos fixos × entradas ÷ (entradas − variáveis), com inteiros grandes e arredondado para cima. Sugestão de meta = ponto de equilíbrio para cima em mil. Combinado da meta = entradas a receber até o fim do mês (inclusive atrasadas). Ponto mais baixo em 60 dias também considera o caixa de agora (um recebimento atrasado não esconde que hoje o caixa é menor). Fôlego arredonda para baixo (não promete o que o caixa não paga).
O seletor de mês saiu da Empresa: tudo é do mês atual; o histórico está nos últimos 6 meses e na lista de lançamentos.

## 016 — Cores e espaço
Decisão: saída sempre em vermelho próprio (`--saida` #b8262b, 5,5:1 no fundo), entrada em verde, com − e + nas listas. Erro continua no tom de tijolo. "A pagar"/"A receber" em ocre; "Atrasado/Atrasada" numa etiqueta laranja queimado, para não se confundir com o vermelho do dinheiro. Escala única em `tokens.css`: 32px entre seções, 12px título→conteúdo, 16px dentro do cartão, 20px nas laterais, 32px de respiro no fim. Nada de reticências em lista: o título quebra em até duas linhas.

## 017 — Sem "sócio" e sem Termos de uso
Decisão: o app mostra sempre o nome (Paulo, Lucas); antes do convite, "quem lança com você". Categorias "Retirada" e "Aporte". Termos de uso saíram (tela, rota e link); a Privacidade fica.
Por quê: o app é só para duas pessoas.

## 018 — Novos avisos do Security Advisor aceitos
Decisão: `gerar_contas_fixas`, `pagar_conta_fixa` e `pular_conta_fixa` são SECURITY DEFINER de propósito (precisam gravar o registro e o lançamento juntos). Só agem na empresa de quem chama, e pular só para quem cadastrou. Testadas em `supabase/teste-regras.sql` (casos 21 a 46).

## 019 — A busca não sobrescreve o que acabou de ser gravado
Decisão: toda gravação passa por `gravando` (Loja.tsx), que conta as gravações em andamento. Uma busca do banco que começou antes de uma gravação terminar é descartada e refeita (até 3 vezes) depois que as gravações acabam.
Por quê: no app publicado, marcar a luz como paga logo depois de cadastrá-la fazia a conta voltar por um instante como atrasada (a busca do cadastro chegava depois e trazia o estado antigo).

## 020 — Teclado das folhas em tela baixa
Decisão: nas folhas com teclado (meta, pagar conta fixa, nova conta fixa, saldo inicial, começar), o valor e o teclado encolhem até 176px de teclado para caber; menos que isso não encolhem e a folha rola. Nunca um botão por cima do teclado. A conferência mede isso nas 4 alturas.

## 021 — Teclado de valor sem conta
Decisão: saem + − = (e os atalhos). Três colunas largas com 1 a 9 e, embaixo, vírgula, 0 e 000; a quarta coluna é só o apagar, na altura toda (segurar limpa). Teclas maiores (números de 30px) e o teclado cresce até 340px no Lançar e 300px nas folhas; o valor digitado vai a 76px. Vale para Lançar, Editar, meta, contas fixas, funcionários, saldo inicial e caixa do Começar.
Por quê: pedido do Fernando (foto 01) e padrão dos teclados de valor no Mobbin (N26, Wealthfront, Lightyear): referencias/pedido-20dez-tarde.md.

## 022 — Cliente no Lançar
Decisão: o chip "Cliente" fica no começo da linha das categorias, separado por um fio. Não cabe uma linha a mais com o teclado maior em 548px, e a linha das categorias já rola de lado (nome longo de cliente não corta). Tocar abre a folha: "Novo cliente" no topo, "Sem cliente" e os clientes do movimento mais recente para o mais antigo (último lançamento ou criação); concluído não aparece. Depois de lançar, o cliente volta para vazio (como categoria e descrição). Na lista, a segunda linha mostra o cliente; sem descrição e sem cliente, a segunda linha diz "Sem cliente".
Banco: `clientes` com unique (id, empresa_id) e `lancamentos (cliente_id, empresa_id)` com chave estrangeira composta, on delete set null (cliente_id): o banco recusa cliente de outra empresa.

## 023 — Histórico
Decisão: aba "Histórico", título "Histórico de lançamentos". Para caber numa linha em 375px, todos os títulos de tela passaram de 32px para 28px (mesmo padrão em todas). Lista de extrato: "Agendados" (data futura do mês, do mais perto para o mais longe) no topo, depois os dias de hoje para trás; cabeçalho de 13px em texto suave, sempre com o total do dia; 20px entre grupos, sem fios. Sem bolinha no Histórico; na Empresa continua a inicial. O mês escolhido fica só na memória (volta para o atual ao abrir o app) e avança só até o último mês com lançamento.

## 024 — Empresa em cartões
Decisão: topo com Caixa hoje e uma linha (aviso de caixa negativo em 60 dias ou fôlego); cartões Meta, Lucro do mês e Próximos 30 dias; lista agrupada com Clientes, Funcionários, Contas fixas, Lançamentos do mês (e o convite, quando só há uma pessoa). Cada um abre a sua tela com voltar (telas/EmpresaDetalhes.tsx e telas/Clientes.tsx). Nas listas (Clientes, Funcionários, Contas fixas), o botão de adicionar fica no topo, à direita do voltar. O convite saiu de Ajustes e abre na própria Empresa.

## 025 — Meta com prazo
Decisão: a meta é valor + dia em que foi criada + fim de um mês (até 12 meses à frente). Entradas sem aporte, já recebidas, do início até o fim do prazo. Por mês = falta ÷ meses que faltam (contando o atual), para cima. Ritmo = entrou ÷ meses desde o início (contando o atual, pelo calendário). Trocar a meta que está valendo mantém o dia do começo; meta nova (ou depois do prazo) começa hoje. Sem meta, a folha já vem com a sugestão (para pagar as contas do mês, para cima em mil) e o prazo deste mês.

## 026 — Funcionários
Decisão: funcionário = conta fixa da categoria Funcionários, que lança sozinha no dia como "Salário <nome>" (sem tabela nova). A tela Contas fixas não lista os salários, mas o total do mês soma os salários e mostra a linha "Funcionários" (com o total deles) que abre a tela de funcionários. O cadastro de conta fixa não oferece mais a categoria Funcionários. Desligar = encerrar (vale até o fim do mês, DECISOES 014).

## 027 — Importar: da empresa ou pessoal
Decisão: cada linha, cada grupo e "Todos" têm as duas opções "Da empresa" e "Pessoal" (um toque vale para o grupo inteiro, como a regra de marcar em grupo). Padrão: da empresa; o que já foi lançado fica sem opção marcada (não entra até escolher "Da empresa"). No Começar, depois do caixa, o passo "Trazer o extrato do banco?" (dá para pular).

## 028 — Exemplo com versão
Decisão: o exemplo é gravado com a versão do app (muda a cada publicação: VITE_VERSAO_APP no vite.config). Ao abrir no modo exemplo com outra versão, o exemplo é gerado de novo. Exemplo novo: clientes nos lançamentos que citam o serviço (Ana e Pedro concluídos), meta de R$ 80.000 do primeiro dia do exemplo até o fim do mês que vem, Fernando e Túlio como funcionários.

## 029 — Gravar logo depois de abrir o app
Decisão: o app abre pela cópia do aparelho e busca o banco em seguida. Antes, quem gravava antes de essa busca terminar via "Só quem lançou pode alterar este lançamento" (a empresa ainda não tinha chegado); agora a camada do banco busca só a empresa na hora e grava (supabase.ts, `minhaEmpresa`). O aviso em tempo real também liga nesse caso. E toda gravação que deu certo atualiza a cópia do aparelho, para quem fecha e abre de novo ver o que acabou de fazer (Loja.tsx, `guardarCopia`).
Por quê: achado na conferência do publicado com o banco de verdade (cadastro feito logo depois de abrir não gravava; ao abrir de novo, o funcionário, a luz e o lançamento da Ana sumiam por um instante). Nada muda na tela nem nas regras.

## 030 — Simulação local reproduzível
A simulação e a conferência usam o build local na porta 4173. O teste bloqueia o service worker para evitar cópia antiga e simula apenas o carregamento da telemetria da Vercel, ausente na prévia. O calendário do Playwright avança um dia a cada dez ações. As animações usam o relógio nativo da página para a duração dos movimentos não depender da data simulada. O total é a soma dos tempos reais de cada navegador, inclusive quando executados em paralelo. Sem nova dependência do projeto.

## 031 — Cadastro direto e lembrete
Cadastro usa o nome editável derivado do e-mail e recupera o convite já guardado pelo link. Um novo cadastro fora de convite começa com a empresa Zelus Planejados, saldo inicial ausente e listas vazias. Lembretes usam horário de São Paulo. A reserva no banco impede envio duplicado para a mesma pessoa no mesmo dia. A entrega usa o aparelho ligado mais recente, e sair da conta revoga a inscrição daquele navegador.
## 030 — Saldo inicial junto do caixa (21/12)
O saldo inicial fica em Empresa → Caixa hoje → Caixa → Saldo inicial e no primeiro acesso, no Começar. Saem o grupo Caixa e o parâmetro `?saldo` de Ajustes. A pessoa confere e corrige o saldo no mesmo lugar em que vê o resultado. Referências em `referencias/lapidacao-21dez.md`.

## 031 — Situação na segunda linha (atualiza 016 e 023)
O valor fica sozinho à direita, alinhado ao título. Atrasado ou Atrasada abre o detalhe em cor de atraso. A pagar ou A receber só aparece no grupo Hoje para um lançamento previsto. Em seguida vêm data quando falta cabeçalho do dia, categoria, cliente, Fixa e pessoa na Empresa. O detalhe cabe em uma linha com reticências. O título pode ocupar duas. O intervalo visível entre linhas e entre grupos é de 20px.

## 032 — Altura visível e teclas de 44px (atualiza 020 e 021)
O app usa a altura e o deslocamento de visualViewport, com innerHeight na falta dele. O mínimo do teclado inclui os três vãos entre as quatro fileiras de 44px. O número e os espaços encolhem e o conteúdo rola se ainda faltar espaço. Os botões seguem no fluxo. A conferência mede as teclas e os botões em Chromium e WebKit, inclusive com um visor menor que a janela.

## 033 — Privacidade e contato para exclusão
Os dados da empresa ficam no Supabase com cópia no aparelho. Enquanto APP.contato estiver vazio, a tela orienta procurar os responsáveis por APP.responsavel. Ao preencher o contato, o endereço aparece como link de e-mail.
