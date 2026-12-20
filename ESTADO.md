# Estado — 20/12/2026 (noite)

Publicado: https://zelus-financeiro-pi.vercel.app (projeto `zelus-financeiro` na Vercel, time acervosia). Última publicação: `dpl_BdKsyCdujizgDQnwHZrHfShpt16k` (68 arquivos, sha1 iguais aos locais, READY).
Código no GitHub: `tacertofiscov2-collab/zelus-financeiro`, `main` = o que está publicado (o deploy.yml pula: o repositório não tem as chaves da Vercel; quem publica é o Claude).

## Pronto e funcionando
- Pedido de 20/12 à tarde inteiro (itens 1 a 10, DECISOES 021 a 029): Entrada antes de Saída em todo lugar; teclado maior sem conta; clientes (Lançar, Editar, Empresa → Clientes, concluir, planilha); aba Histórico; Ajustes só da pessoa logada, sem função; Empresa em cartões que abrem tela própria; meta com prazo; funcionários; importar "Da empresa" ou "Pessoal" e o passo do extrato no Começar; exemplo gerado de novo a cada publicação; mês volta para o atual ao abrir.
- 71 testes (vitest). `ferramentas/conferir3.py` local: 681 verificações sem erro (prints em entrega/prints/v4). `conferir3_sb.py` no publicado com o banco de verdade: 681 sem erro (entrega/prints/v4-banco). As 4 alturas olhadas.

## Números do exemplo conferidos à mão (hoje = 20/12/2026) × tela
| O quê | Conta à mão | Tela |
|---|---|---|
| Caixa hoje | 15.000 + 420 (out) + 3.130 (nov) − 3.720 (dez até 20) = 14.830,00 | R$ 14.830,00 |
| Fôlego | 14.830 ÷ 8.320 = 1,78 → 1,7 | Dá para 1,7 meses |
| Próximos 30 dias | entra 1.500 + 7.000 + 7.200 = 15.700; sai 5.200; 2 atrasados (luz, parcela do Marcos) | 15.700 / 5.200 / 2 atrasados / caixa em 19/01 R$ 25.330,00 |
| Meta (1/10 a 31/01, R$ 80.000) | entrou out 17.280 + nov 21.120 + dez 12.200 = 50.600; falta 29.400; ÷ 2 meses (dez, jan) = 14.700; ritmo 50.600 ÷ 3 = 16.866,67; 80.000 × 3 ÷ 50.600 = 4,7 → 5º mês = fevereiro | R$ 50.600 de 80.000 · Faltam R$ 29.400 · R$ 14.700 por mês · chega em fevereiro de 2027 |
| Clientes | Juliana 15.400 − 2.590 = 12.810 (83%); Marcos 5.720 (+1.500 a receber); Carla 7.000 − 2.350 = 4.650 (66%); Sérgio 5.200 (+7.200 a receber); Ana 12.600 − 2.120 = 10.480 (83%, concluída); Pedro 4.680 (concluído) | iguais, Ana e Pedro em Concluídos |
| Funcionários | Fernando 2.400 + Túlio 2.200 = 4.600 | R$ 4.600,00 |
| Contas fixas | 4.600 + 2.500 + 650 + 120 + 450 = 8.320 | R$ 8.320,00 (linha Funcionários −R$ 4.600,00) |
| Ponto de equilíbrio | 8.320 × 38.400 ÷ (38.400 − 8.980) = 10.859,56 | R$ 10.859,56 · sobram R$ 77 |
| Resultado dez até 20 | 12.200 − 11.920 = 280 (2,3%); nov 1–20: +350 | +R$ 280,00 · 2,3% · nov +R$ 350,00 |
| Material ÷ entradas | 2.660 ÷ 12.200 = 21,8% | 22% |

## Banco
- Supabase `zelus-financeiro` (conta fernandofaria1346, Postgres 17). Esquema completo em `supabase/schema.sql`.
- Migração 003 (`supabase/migracao-003-clientes-meta.sql`) aplicada em 20/12/2026 à noite. `teste-regras.sql`: os 67 casos deram o esperado.
- Contas de teste apagadas no fim; contagem conferida: 0 contas de teste, 0 empresas, 0 clientes, 0 lançamentos.
- Para apagar de novo depois de um `conferir3_sb.py`: `delete from public.empresas where id in (select empresa_id from public.socios where usuario_id in (select id from auth.users where email like '%@zelus.test')); delete from auth.users where email like '%@zelus.test';`

## Corrigido na conferência do publicado (DECISOES 029)
- Gravar logo depois de abrir o app (antes de a busca do banco terminar) falhava com "Só quem lançou pode alterar". Agora grava.
- Ao fechar e abrir de novo, o que acabou de ser gravado sumia por um instante (cópia do aparelho antiga). Agora a cópia é atualizada a cada gravação.

## Problemas conhecidos
- Sem trabalhar offline. Sem "Esqueci a senha" (DECISOES 012).
- Privacidade ainda diz que os dados ficam no aparelho (texto antigo, de antes do Supabase). Fora do pedido.
- PWA no iPhone: o Safari pode mostrar a versão antiga até fechar e abrir o app de novo.

## Próxima tarefa
- Lapidação no Codex na nuvem (PROMPT-CODEX-1-lapidacao.md, prints em referencias/prints-20dez-noite/); depois os testes pesados (PROMPT-CODEX-2-testes.md). O Claude revisa cada PR e publica.
