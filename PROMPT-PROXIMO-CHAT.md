Você vai continuar o app financeiro da Zelus Planejados (marcenaria de planejados de dois primos; nos exemplos, Paulo e Lucas). O projeto está no zip anexado "zelus-financeiro.zip". Descompacte, rode `npm install` e leia, nesta ordem: CLAUDE.md, ESTADO.md, MAPA.md, DECISOES.md. Siga as skills gosto-fernando, referencias-mobbin, leitura-economica, edicao-cirurgica, testes-essenciais e revisao-entrega. Se o zip não vier, avise e pegue o código pela última publicação na Vercel (deployment dpl_BdKsyCdujizgDQnwHZrHfShpt16k, projeto prj_OxJuxcbNW52P46eJYCS4d38TyZc7, time team_FEYHxTDdoMg05Xt72RjZ2RSE).

App publicado: https://zelus-financeiro-pi.vercel.app (Vite + React + TypeScript + Tailwind 4, PWA). Banco e login no Supabase. O Fernando não é programador: ele quer receber pronto, conferido e publicado, sem idas e vindas. Ele deu liberdade de criação no que está marcado como "decida você", desde que fique minimalista, profissional e no padrão do Mobbin.

## Onde paramos
O pedido de 20/12 à tarde foi entregue inteiro e está no ar (ESTADO.md e DECISOES 021 a 029): Entrada antes de Saída, teclado maior sem conta, clientes, aba Histórico, Ajustes só da pessoa, Empresa em cartões que abrem tela própria, meta com prazo, funcionários, importar "Da empresa" ou "Pessoal", exemplo gerado de novo a cada publicação. Migração 003 aplicada e os 67 casos do teste-regras.sql deram o esperado.

## O que fazer
O que o Fernando escrever abaixo desta linha é o pedido novo. Se ele não escrever nada, pergunte o que quer ajustar depois de usar o app. Pendente fora do pedido (só faça se ele pedir): o texto da Privacidade ainda diz que os dados ficam no aparelho.

## Como trabalhar (ordem)
1. Leia só o necessário (MAPA.md, depois trechos). Antes de propor tela nova, busca curta no Mobbin e cartão em referencias/ (skill referencias-mobbin). Só pesquisar: a conta do Mobbin é compartilhada.
2. Dados e banco primeiro (tipos, contas.ts com testes, repositório local, supabase.ts, migração, schema.sql, teste-regras.sql), depois as telas.
3. Depois de cada bloco que funciona, atualize o ESTADO.md (feito, falta, onde parou): o contexto pode acabar no meio.

## Como publicar e mexer no banco (já funciona assim)
- Publicar: conector da Vercel, `create_deployment` com target production no projeto acima. Arquivo que não mudou vai por sha1 + tamanho; o que mudou vai escrito (utf-8). Com muitos arquivos mudados, mande-os escritos em partes por deployments de prévia (sem target, 1 a 3 arquivos por vez; arquivo grande vai sozinho): o que já subiu fica guardado pelo sha1. Depois, um deployment de produção com todos os 68 arquivos por sha1 (a lista é a do último deployment: `list_deployment_files` dele, com o "src/" da frente tirado). Confira os sha1 com `list_deployment_files` (lá os caminhos aparecem com "src/" na frente) e o READY com `get_deployment`. Não vão testes (*.test.ts), src/ia/, package-lock.json nem arquivos apagados. Ao escrever o arquivo no JSON, barra invertida do código vira barra dupla (ex.: `/[\\u0300-\\u036f]/`) e o sha1 tem que bater com o local.
- Banco: projeto Supabase `zelus-financeiro` (ref mlcpkknhrntmndmvvrgj), conta fernandofaria1346, org tacertofisco.v2, Postgres 17. O conector do Supabase desta conta Claude é de OUTRA conta: use o painel pelo Claude in Chrome (o Chrome do Fernando já está logado nessa conta). Se o Claude in Chrome disser que a extensão não está conectada, peça ao Fernando para deixar o Chrome aberto e tente de novo; o navegador do app (Claude Browser) não está logado nessa conta. SQL Editor em supabase.com/dashboard/project/mlcpkknhrntmndmvvrgj/sql/new; preencha com `window.monaco.editor.getModels()[0].setValue(sql)` e clique em Run. SQL com delete ou alter abre a janela "Potential issue detected": confirme em "Run query". Leia o resultado com `document.querySelector('main').innerText` (o retorno corta em 1.000 caracteres: leia em partes com indexOf). Toda mudança de banco: migração em supabase/, schema.sql atualizado e teste-regras.sql rodado (transação que se desfaz sozinha), com todos os casos dando o esperado.
- Teste de ponta a ponta no publicado: o Fernando já liberou criar teste1@zelus.test e teste2@zelus.test e apagar no fim com `delete from public.empresas where id in (select empresa_id from public.socios where usuario_id in (select id from auth.users where email like '%@zelus.test')); delete from auth.users where email like '%@zelus.test';`. Confira que a contagem voltou a zero. Apague também antes de rodar de novo.
- Conferência: ferramentas/conferir3.py (local, com `npm run build && npx vite preview --port 4173`) e ferramentas/conferir3_sb.py (publicado + banco). Atualize o script para as telas novas e mantenha as checagens que já existem: nada cortado, sem rolar "só um pouquinho", sem barra, mesmo respiro no fim, linhas com duas linhas, botão nunca por cima do teclado. Alturas obrigatórias: 375x630, 375x548, 390x844 e 1280x800. Olhe você mesmo os prints antes de entregar. O publicado pega o que o local não pega (tempo do banco de verdade): rode os dois.
- O app é PWA: depois de publicar, o Safari do Fernando pode mostrar a versão antiga até fechar e abrir de novo. Avise isso na resposta final.

## Regras
- Não mude tela, texto ou regra que não foi pedida. O que o Fernando conta como contexto não vira texto na tela.
- Toda correção vale para todas as telas parecidas (os dois lados de cada fluxo, entrada e saída, com e sem cliente, com e sem meta, uma ou duas pessoas).
- Cada toque leva ao lugar certo; todo fluxo novo tem voltar, estado vazio e erro.
- Toda gravação nova passa por `gravando` na Loja (DECISOES 019 e 029).
- Nunca escrever "sócio" no app. Não publicar e-mail de ninguém.
- Registre em DECISOES.md cada decisão que você tomar no "decida você".

## Pronto quando
`npm run typecheck`, `npm run test` e `npm run build` passam. conferir3.py passa no local e conferir3_sb.py passa no publicado, sem erro. Você olhou os prints das 4 alturas. Números novos conferidos à mão numa tabela no ESTADO.md. As contas de teste foram apagadas e a contagem voltou a zero. ESTADO.md, DECISOES.md e MAPA.md atualizados, e o zip do projeto (sem node_modules) entregue ao Fernando com este arquivo atualizado para o próximo chat.
Resposta final curta, em português: o que mudou, o link, e o que ficou pendente (se houver).
