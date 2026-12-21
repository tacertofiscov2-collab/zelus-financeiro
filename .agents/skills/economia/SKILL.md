---
name: economia
description: "Use em TODA alteração, correção ou ajuste num projeto que já existe. Faz o Codex achar só os arquivos certos pelo MAPA.md e pelo ESTADO.md, sem reler o projeto inteiro, e deixa o projeto organizado e enviado ao GitHub para a próxima tarefa gastar pouco."
---

# Skill Economia — mexer no projeto gastando o mínimo

## Antes de mexer (nunca releia o projeto inteiro)
0. `git status -sb` e `git pull --ff-only`: confirme a branch e parta do que está no GitHub. Crie a branch da tarefa (`feat/<assunto>`) se ainda estiver em outra.
1. Leia só `MAPA.md` e `ESTADO.md` na raiz.
2. Se existir `MAPA_CODIGO.md` (gerado por `npm run mapa`), use para achar a função e a linha exata. Se a estrutura mudou, rode `npm run mapa` antes.
3. Pelo mapa, escolha os arquivos que a tarefa toca (normalmente 1 a 3).
4. Se o mapa não bastar, procure com busca de texto em vez de abrir pastas: `rg -l "palavra" src` (quais arquivos) e depois `rg -n "palavra" arquivo` (qual linha).
5. Abra só os arquivos escolhidos. Arquivo grande: leia só o trecho necessário (40 a 80 linhas em volta).
6. Não leia `node_modules`, `dist`, `entrega/prints`, `referencias/` (só o print citado), arquivos de lock, imagens ou PDFs sem necessidade.

## Enquanto mexe
- Mude só o necessário para a tarefa. Nada de refatorar o que não foi pedido.
- Edite por trecho; não reescreva um arquivo inteiro para mudar poucas linhas.
- Se um arquivo passar de 200 linhas, divida em arquivos menores com nomes em português.
- Para conferir, rode em vez de reler: typecheck e o teste do que mudou; o build uma vez no final.
- Erro: leia só o fim da saída e vá direto à linha citada. Mesmo erro depois de 2 tentativas: volte ao último commit bom e registre no ESTADO.md.
- Não repita no relatório código que já está nos arquivos.

## Depois de mexer (deixa a próxima tarefa barata)
1. Atualize `MAPA.md` se criou, renomeou ou apagou arquivo (1 linha por arquivo: caminho — para que serve) e rode `npm run mapa` se o projeto tiver.
2. Atualize `ESTADO.md` (máx. 30 linhas), substituindo o que ficou velho:
   - O que está pronto e funcionando.
   - O que é MOCK.
   - Problemas conhecidos.
   - Próxima tarefa sugerida.
3. Commit pequeno na branch de trabalho, com mensagem em português dizendo o que mudou.
4. Tarefa terminada: `git push` da branch e PR aberto, sem merge. Nunca termine com commit só no PC.

## Se MAPA.md ou ESTADO.md não existirem
Crie os dois primeiro, olhando só a árvore de pastas e o package.json, e depois siga a tarefa.

## Relatório final (curto)
O que mudou (arquivos), a evidência (comando e fim da saída de typecheck, testes e build), como testar, se sobrou algo pendente e os links do PR e da prévia.
