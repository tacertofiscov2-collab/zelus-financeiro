# Zelus Financeiro

## Problema
Os dois sócios da Zelus Planejados (marcenaria de planejados pequena: um galpão, uma máquina) anotam o financeiro em papel, esquecem lançamentos e não sabem quem lançou o quê.

## Quem usa (e quem paga)
Os dois sócios da Zelus, no celular, muitas vezes no galpão ou na loja de material / Ninguém paga (projeto interno).

## Promessa
Abrir, digitar o valor e lançar, como numa calculadora. O app separa entradas, saídas e quem lançou, e mostra o caixa e o que vem pela frente.

## Hipótese que o MVP testa
Se lançar for tão rápido quanto anotar no papel, os dois param de usar o papel em uma semana.

## Fluxo principal (passo a passo)
1. Abre o app: já cai no teclado de lançar.
2. Digita o valor (pode somar: 480 + 120), escolhe saída ou entrada; categoria, descrição e data são opcionais.
3. Toca em Lançar. O lançamento fica no nome de quem usa aquele celular.
4. Em Lançamentos e Resumo, vê o mês, o caixa, a projeção e quanto cada sócio lançou.

## Telas
| Tela | Para quê | Ação principal |
|---|---|---|
| Boas-vindas | Entrar ou criar o acesso da empresa | Criar acesso da empresa |
| Criar acesso / Entrar | E-mail e senha da empresa (um acesso para os dois) | Continuar / Entrar |
| Começar (3 passos) | Sócios (nome e função), quem usa este celular, caixa de hoje | Continuar |
| Lançar | Teclado de lançamento rápido | Lançar |
| Lançamentos | Lista do mês por dia, filtro por tipo e por sócio | Abrir e editar um lançamento |
| Editar lançamento | Mesmo teclado, com quem lançou e quando | Salvar / Marcar como pago ou recebido |
| Resumo | Caixa hoje, próximos 30/60/90 dias, mês por categoria e por sócio | Trocar o mês |
| Importar extrato | Colar o extrato do banco (ou OFX/CSV), revisar e importar | Importar |
| Ajustes | Empresa, sócios, este celular, saldo inicial, planilha, instalar, sair | — |

## O que a IA faz
Nada neste MVP. A categoria do extrato é sugerida por palavras-chave.

## Dados/integrações
- Lançamentos, sócios e acesso — MOCK na prévia: ficam no aparelho (localStorage), atrás de uma camada de dados pronta para o Supabase (`supabase/schema.sql`).
- Dados pessoais: nome dos sócios e e-mail da empresa.

## Fora do escopo
- Contas bancárias separadas, cartão de crédito, conciliação automática, nota fiscal, orçamento de projeto.
- Recuperar senha (entra com o Supabase).

## Referências
- Mobbin: GoPay, YNAB, Expensify e Copilot (teclado de lançamento); Starling e Monzo (lista por dia); Quicken e Origin (projeção e resumo); YNAB e Monzo (revisão de importação); Origin (sócio). Cartões em `referencias/`.

## Stack e porte
Template acervo-base (Vite + React + TS + Tailwind, PWA). Porte: M (login e banco, 9 telas, 2 fluxos).

## Como vamos validar
- Os dois sócios lançam tudo pelo app por 7 dias sem voltar ao papel.
- Um lançamento leva menos de 5 segundos do toque no ícone ao "Lançado".

## Pronto quando
- Fluxo principal funcionando no celular, sem rolagem na tela de lançar.
- Publicado com link, PWA instalável, privacidade e termos preenchidos.
- Com o Supabase: os dois sócios veem os mesmos lançamentos em celulares diferentes.
