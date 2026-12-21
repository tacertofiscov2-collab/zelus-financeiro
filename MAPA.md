# Mapa do projeto

Uma linha por pasta ou arquivo importante. Atualizar sempre que criar, mover ou apagar algo.
O índice completo de funções e componentes, com número de linha, fica em MAPA_CODIGO.md (gerado por `npm run mapa`).

- `AGENTS.md` — regras do Fernando e instruções do projeto para o Codex local e na nuvem
- `.agents/skills/mvp/SKILL.md` — criação de um MVP a partir do BRIEF.md e das referências
- `.agents/skills/economia/SKILL.md` — ajustes em projetos existentes com leitura focada
- `BRIEF.md` — o que é o MVP, fluxo, telas, fora do escopo, como validar
- `ESTADO.md` — onde paramos (máx. 30 linhas)
- `DECISOES.md` — decisões tomadas e por quê
- `PROXIMOS-PASSOS.md` — o que foi cortado do MVP e ideias para depois
- `REVISAO.md` — checklist da revisão antes do merge
- `referencias/` — prints, cartões do Mobbin (`pedido-20dez-tarde.md`, prévias em `mobbin/`) e o pedido com fotos em `prints-20dez-tarde/`
- `receitas/` — soluções que já funcionaram, para reaproveitar
- `entrega/prints/` — prints da conferência visual
- `src/Rotas.tsx` — rotas do app
- `src/telas/` — Entrar (login, esqueci a senha), CriarConta, NovaSenha (link do e-mail), Convite (/convite/CODIGO), Comecar (criar a empresa ou entrar pelo convite, chamar a outra pessoa, caixa, trazer o extrato), Lancar, Historico (/historico: o que eu lancei, mês a mês), Empresa (resumo em cartões: caixa, meta, lucro do mês, próximos 30 dias e a lista Clientes/Funcionários/Contas fixas/Lançamentos do mês), EmpresaDetalhes (telas que os cartões abrem: Caixa, MetaTela, ResumoMes, Proximos, ContasFixasTela, Funcionarios), Clientes (lista com o lucro e ClienteDetalhe), LancamentosEmpresa, Importar (da empresa ou pessoal), Ajustes (só a pessoa logada), Exemplo; `legais/` tem a privacidade
- `src/componentes/` — Layout (abas, Titulo, Pagina, TelaDetalhe com voltar e botão de adicionar), Botao, Campo, Estados, Folha (sobe de baixo), Avisos (topo, com desfazer), Teclado (3 colunas de números e o apagar na altura toda, sem conta), EditorLancamento (valor + teclado + chip Cliente, usado em lançar e editar), EditarLancamento (o meu edita; o da outra pessoa só mostra), ListaDoMes (Agendados no topo e os dias com o total; na Empresa também os cartões Tudo/Entradas/Saídas), LinhaLancamento (também LinhaOcorrencia, da conta fixa a pagar), SeletorData, EntradaValor (valor + teclado das folhas; encolhe até 176px de teclado em tela baixa), Basicos (Segmentado, Chip, Avatar, SeletorMes, Grupo, Cartao, Lista, LinhaLista, LinhaDado, CartaoLink, Interruptor, Marcar), Clientes (chip, folha de escolher/criar e renomear), ContasFixas (lista de contas fixas ou de funcionários, folha de cadastrar/editar/encerrar ou desligar, só ver, marcar como paga), FolhaMeta (valor e prazo), BarrasMeses
- `src/estado/` — Loja.tsx (estado e ações; toda gravação passa por `gravando`, para a busca do banco não sobrescrever o que acabou de ser gravado, e atualiza a cópia do aparelho; exemplo gerado de novo quando muda a versão do app), useMesSalvo (mês escolhido, só na memória; avança até o último mês com lançamento)
- `src/dados/app.ts` — nome, promessa e contato do app (trocar em projeto novo)
- `src/dados/formatar.ts` — moeda (centavos → R$), data e nome
- `src/dados/` — tipos, categorias (de marcenaria), datas, teclado (números, vírgula, 000, apagar), contas (todas as contas: caixa, projeção com contas fixas, meta com prazo, margem, ponto de equilíbrio, fôlego, 6 meses, clientes, funcionários), extrato (leitor de texto/OFX/CSV), planilha (CSV, com a coluna Cliente), repositorio (interface + versão no aparelho, usada no exemplo e nos testes), supabase (banco e login de verdade; grava mesmo antes de a primeira busca terminar), convite, mensagens (textos de erro), exemplo (empresa fictícia), instalacao (PWA)
- `supabase/schema.sql` — tabelas, RLS, GRANT, funções de convite e de contas fixas (estado completo do banco)
- `supabase/migracao-002-contas-fixas.sql` — o que mudou em 20/12/2026 (meta e contas fixas), para rodar uma vez
- `supabase/migracao-003-clientes-meta.sql` — clientes e meta com prazo (20/12/2026 à tarde), para rodar uma vez
- `supabase/teste-regras.sql` — testa as regras numa transação que se desfaz sozinha (67 casos)
- `ferramentas/conferir3.py` — conferência de ponta a ponta (local) e nas 4 alturas; `conferir3_sb.py` roda a mesma contra o app publicado e o banco
- `scripts/gerar-icones.mjs` — gera os PNG do app a partir de `scripts/icone.svg` (roda no build)
- `public/marca/` — logo e Z da Zelus em vetor
- `src/ia/` — regras de IA e prompts
- `src/estilo/tokens.css` — cores (entrada, saída, atrasado), fonte, raios, movimento e a escala de espaço; `global.css` liga ao Tailwind (gap-secao, p-item, px-lado, pb-fim)
- `scripts/gerar_mapa.py` — gera MAPA_CODIGO.md
- `.github/workflows/ci.yml` — confere typecheck, testes e build a cada push
- `.github/workflows/deploy.yml` — publica na Vercel: branch/PR → preview (link comentado no PR), main → produção; sem chaves, pula
- `BUGS.md` — reprodução, gravidade, correção e testes das falhas encontradas
- `src/dados/empresas.test.ts` — 500 empresas com semente fixa e contas independentes
- `src/dados/limites.test.ts` — metas inválidas, restauração e salários na virada do mês
- `ferramentas/simular_uso.py` — simulação local por tempo, motor, data, altura e semente
- `ferramentas/acoes_uso.py` — cadastro, convite, alternância de usuário e operações pela interface
- `ferramentas/acoes_fixas.py` — ações de funcionários e contas fixas
- `ferramentas/conferir_saldos.py` — recálculo independente das telas em Python
- `ferramentas/rodar_conferencia.py` — executa conferir3.py com os navegadores do Playwright
- `entrega/simulacao/` — logs e capturas das falhas por execução
