# BRIEF — Zelus Financeiro

Porte: **M** (login + banco, ~14 telas, 2 usuários, Realtime).

## Problema
A Zelus Planejados (marcenaria de móveis planejados, Divinópolis/MG) tem 2 sócios que controlam o dinheiro no papel. Não sabem o lucro de cada obra, o que têm a receber, o que vence, quanto cada um tirou ou pagou do bolso, nem se vão bater as metas do ano.

## Público
Os 2 sócios, no celular, na oficina. Meta de uso: lançar algo em menos de 10 segundos. Sem monetização.

## Princípio
Quase tudo é opcional. Obrigatório só o mínimo (conta: nome, e-mail, senha; lançamento: valor; obra: título; meta: tipo e valor). O app funciona com o que eles preencherem e nunca trava por falta de dado. Onde faltar informação, a tela mostra o que tem e uma linha curta dizendo o que preencher para ver mais.

## Fluxo principal
Lançar gasto/recebimento → ver na Início o caixa, a previsão, o que vence e a meta → ver o lucro de cada obra.

## Telas (ordem de construção)
Navegação fixa no rodapé: Início · Obras · [+] · Contas · Mais. O [+] (círculo preto 48px) abre a folha "Lançar" de qualquer tela. Ícones Lucide de contorno, com rótulo.

1. **Entrar / Criar conta** — fundo `--marca-bege`, logo 112px, formulário em folha branca. Abas Entrar | Criar conta. Criar: nome, e-mail, senha (mín. 6). Entrar: e-mail, senha, "Esqueci a senha".
2. **Primeiro acesso** (conta sem empresa) — "Criar a empresa" (nome já preenchido "Zelus Planejados") ou "Tenho um código de convite" (6 caracteres).
3. **Início** — logo 28px no topo; Caixa hoje (32px) + "Previsto em 30 dias"; Este mês (Entrou verde, Saiu, Sobrou + barra; toque → Relatório); Meta ativa mais próxima do fim (barra, "Faltam R$ X · R$ Y por mês", "No ritmo atual: R$ Z até 31/12"); Próximos 7 dias (atrasados no topo em vermelho, "atrasado há X dias"); Obras em andamento; Últimos 5 lançamentos com quem lançou ("Carlos · há 2 h") e "Ver tudo" → Extrato. Sem cards em volta de tudo.
4. **Lançar** (folha de baixo) — abas Gasto | Recebimento | Sócio. Valor grande com máscara de centavos (único obrigatório). Gasto: categoria em chips, "De qual obra? (opcional)", "Quem pagou?" Caixa da empresa | sócio 1 | sócio 2, data com setas ±1 dia, "Já foi pago?" Sim | A pagar (+ vencimento), observação, comprovante (foto). Recebimento: parcelas em aberto para marcar recebida, ou entrada avulsa. Sócio: Retirada | Aporte | Reembolso + qual sócio. Salvar → aviso "Lançado" com Desfazer (5 s).
5. **Obras** — abas Em andamento | Entregues; busca; título, cliente, barra recebido/total, lucro (ou "—").
6. **Nova/editar obra** — título obrigatório; cliente, telefone, valor fechado, custo previsto, entrega prevista, observação opcionais; seção recolhida "Combinar pagamento (opcional)": sinal (% ou R$) + nº de parcelas + 1º vencimento → parcelas editáveis antes de salvar.
7. **Obra (detalhe)** — valor fechado, recebido, falta receber (barra); lucro e margem; previsto × realizado; aviso "A oficina está bancando R$ X desta obra"; abas Parcelas | Gastos; status; WhatsApp do cliente (wa.me).
8. **Contas** — abas A receber | A pagar; grupos Atrasadas, Esta semana, Este mês, Depois, Sem data; marcar pago/recebido com 1 toque (com desfazer).
9. **Mais** — Metas, Sócios, Extrato, Relatório do mês, Ajustes, Sair.
10. **Metas** — abas Ativas | Concluídas; nova meta: tipo (Faturamento | Lucro | Guardar em caixa), valor, até quando (padrão 31/12), nome opcional.
11. **Sócios** — por período: retirou, aportou, pagou do bolso, a reembolsar; com divisão preenchida, quanto cada um deveria ter retirado; "Registrar reembolso".
12. **Extrato** — tudo agrupado por dia, com quem pagou e quem lançou; filtros; editar; excluir com confirmação.
13. **Relatório do mês** — Entrou, Saiu, Sobrou; saídas por categoria (barras horizontais); obras entregues com lucro; "Exportar planilha (CSV)".
14. **Ajustes** — nome da empresa; saldo em caixa no início (opcional); divisão do lucro (opcional); "Convidar sócio" (código + "Enviar pelo WhatsApp"); categorias; contas fixas do mês; meu nome; trocar senha.

Toda tela: vazio com 1 ação clara, carregando (esqueleto), erro ("Tentar de novo"). Textos curtos em PT-BR ("Entrou", "Saiu", "Sobrou", "A receber", "A pagar"), sem emoji, sem ícone decorativo, sem Title Case, sem gradiente, sem badges.

## Regras de dinheiro
Estão implementadas e testadas em `src/dominio/` (fonte da verdade). Resumo:
- Valores sempre em **centavos** (inteiro). Fuso America/Sao_Paulo.
- Gasto pago do bolso do sócio não sai do caixa: é custo e vira dívida da empresa com o sócio até um reembolso.
- Retirada, aporte e reembolso não contam como gasto.
- Obra cancelada sai de todos os totais.

## Fora do v1
Impostos calculados (imposto entra como gasto na categoria "Impostos"), orçamento com cálculo de chapas, plano de corte, estoque, NF-e, boleto/cobrança, conciliação bancária, produção por etapa, IA, offline.

## Pronto quando
Com 2 contas em 2 navegadores: A cria a empresa e convida; B entra pelo código; A cadastra obra só com título e B lança um gasto nela (aparece na hora para A); obra com valor, sinal + 3 parcelas, 3 gastos (1 do bolso), sinal recebido; meta de faturamento até 31/12; caixa, previsão, lucro da obra, meta e sócios batem com os testes de domínio.
