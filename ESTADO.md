# Estado — testes pesados sobre publicado-20dez

Publicado: https://zelus-financeiro-pi.vercel.app (projeto `zelus-financeiro` na Vercel, time acervosia). Última publicação: `dpl_BdKsyCdujizgDQnwHZrHfShpt16k`.

## Pronto
- Base publicada de 20/12. Esta rodada não publicou nem alterou o banco. Arquivos da lapidação preservados.
- Corrigidos no modo local o aceite de metas inválidas e a duplicação por ID na restauração. Ver BUGS.md.
- Typecheck, 82 testes e build passaram. O Vite avisa sobre um pacote maior que 500 kB.
- 500 empresas com semente fixa, viradas de calendário, salário, isolamento e restauração.
- Seis sementes em quatro tamanhos. 280 ações, 28 auditorias, 66min16s somados entre navegadores, 35min49s em WebKit. Últimas passadas sem falha. Ver entrega/simulacao/README.md.
- conferir3.py passou nas 681 verificações em cada motor usando ferramentas/rodar_conferencia.py.

## Modo de teste
- Paulo e Lucas simulados no navegador, armazenamento local e telemetria simulada. Service worker bloqueado nos testes.
- Sem teste simultâneo no publicado. A rede negou o acesso ao app e ao Supabase com HTTP 403. Nenhuma conta remota criada.

## Banco
- Supabase `zelus-financeiro` (conta fernandofaria1346, Postgres 17). Esquema completo em `supabase/schema.sql`.
- Migração 003 (`supabase/migracao-003-clientes-meta.sql`) aplicada em 20/12/2026 à noite. `teste-regras.sql`: os 67 casos deram o esperado.

## Problemas conhecidos
- Sem trabalhar offline e sem recuperação de senha. Privacidade ainda descreve o modo local.
- No iPhone pode ser necessário fechar e reabrir o app para atualizar.

## Próxima tarefa
- Testar concorrência e queda de rede no publicado em ambiente com acesso ao Supabase. Integrar a lapidação em separado.
