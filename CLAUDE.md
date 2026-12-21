# Zelus Financeiro

Financeiro dos dois sócios da Zelus Planejados (marcenaria): abrir, digitar o valor e lançar; caixa, projeção e quem lançou. Porte: M (login e banco, 9 telas, 2 fluxos).

Siga as skills leitura-economica, edicao-cirurgica e fluxo-pro. Comece lendo ESTADO.md e MAPA.md; abra código só pelo caminho que eles indicarem.

## Conferir o trabalho
- `npm run typecheck` · `npm run test` · `npm run build`
- Um teste: `npx vitest run caminho/do/arquivo.test.ts`
- Prévia: projeto `zelus-financeiro` na Vercel (time acervosia), publicado pelo conector. Conferência visual: `python ferramentas/conferir3.py` com `npm run build && npx vite preview` (fluxo de Paulo e Lucas, contas fixas, meta e as alturas 375x630, 375x548, 390x844 e 1280x800); `conferir3_sb.py` contra o publicado e o banco. Prints em entrega/prints/v3.

## Lugares enganosos do código
- `useFecharNoVoltar`: folha empurra uma entrada no histórico para o voltar do celular fechar a folha. Ao fechar por outro motivo, volta depois de 120 ms (se a tela mudou, não volta).
- Publicação sem GitHub (por enquanto): o conector da Vercel recebe o código-fonte e a Vercel faz o build. Arquivo que não mudou vai por sha1 + tamanho; só o que mudou vai escrito na chamada. Os ícones PNG são gerados no build (`scripts/gerar-icones.mjs`).
- Valores sempre em centavos; datas `AAAA-MM-DD` locais (`src/dados/datas.ts`). Toda conta de dinheiro fica em `src/dados/contas.ts`, com teste.
- Contas fixas existem em três lugares com a mesma regra: `ocorrenciasParaGerar` (contas.ts), o repositório local e a função `gerar_contas_fixas` do banco. Mudou uma, mude as outras e rode `supabase/teste-regras.sql`.
- Espaço só pela escala de `tokens.css` (gap-secao, gap-titulo, p-item, px-lado, pb-fim). Tela nova com abas usa `Pagina`.
- Permissão entre sócios existe em dois lugares: `podeAlterar` na Loja (esconde botões) e as policies de `supabase/schema.sql` (o banco recusa). Mudou uma, mude a outra.
- Sem `VITE_SUPABASE_URL`/`VITE_SUPABASE_PUBLISHABLE_KEY` o app usa o repositório local (bom para testar o fluxo inteiro em localhost). As duas ficam nas variáveis do projeto na Vercel.
- O banco está na conta Supabase fernandofaria1346, não na do conector (acervosia). SQL pelo painel no Chrome; ver DECISOES 011.

## Decisões que não estão no código
- Ver DECISOES.md.

## Corrigido 2 vezes (não repetir)
- (anotar aqui)
