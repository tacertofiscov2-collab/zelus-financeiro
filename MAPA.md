# Mapa do projeto

Uma linha por pasta ou arquivo importante. Atualizar sempre que criar, mover ou apagar algo.
O índice completo de funções e componentes, com número de linha, fica em MAPA_CODIGO.md (gerado por `npm run mapa`).

- `BRIEF.md` — o que é o MVP, fluxo, telas, fora do escopo, como validar
- `ESTADO.md` — onde paramos (máx. 30 linhas)
- `DECISOES.md` — decisões tomadas e por quê
- `PROXIMOS-PASSOS.md` — o que foi cortado do MVP e ideias para depois
- `REVISAO.md` — checklist da revisão antes do merge
- `referencias/` — prints e `ADAPTACAO.md` (o que manter, cortar e trocar das referências)
- `receitas/` — soluções que já funcionaram, para reaproveitar
- `entrega/prints/` — prints da conferência visual
- `src/Rotas.tsx` — rotas do app
- `src/telas/` — uma tela por arquivo; `legais/` tem privacidade e termos
- `src/componentes/` — Layout, Botao, Campo, Estados (vazio, carregando, erro)
- `src/dados/app.ts` — nome, promessa e contato do app (trocar em projeto novo)
- `src/dados/formatar.ts` — moeda, número e data em pt-BR (com testes)
- `src/ia/` — regras de IA e prompts
- `src/estilo/tokens.css` — cores, fonte, raios e movimento; `global.css` liga ao Tailwind
- `scripts/gerar_mapa.py` — gera MAPA_CODIGO.md
- `.github/workflows/ci.yml` — confere typecheck, testes e build a cada push
- `.github/workflows/deploy.yml` — publica na Vercel: branch/PR → preview (link comentado no PR), main → produção; sem chaves, pula
