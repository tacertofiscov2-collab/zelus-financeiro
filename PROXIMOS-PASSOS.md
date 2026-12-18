# PRÓXIMOS PASSOS — em ordem

Marque [x] ao terminar cada item e atualize ESTADO.md. Um commit por item.

## Fundação
- [x] Marca, ícones, tokens, index.html, manifest
- [x] BRIEF.md com telas e regras
- [x] Migration `supabase/migrations/0001_zelus.sql`
- [x] Regras de dinheiro em `src/dominio/` + testes (vitest) — 21 testes passando
- [ ] Cliente Supabase (`src/dados/supabase.ts`) + sessão/empresa (`src/dados/sessao.tsx`) + `.env.example`

## Telas (uma por commit; mobile 390px primeiro)
- [ ] Moldura: rodapé Início · Obras · [+] · Contas · Mais + folha "Lançar"
- [ ] 1 Entrar / Criar conta
- [ ] 2 Primeiro acesso (criar empresa ou código de convite)
- [ ] 3 Início
- [ ] 4 Lançar (folha)
- [ ] 5 Obras
- [ ] 6 Nova/editar obra
- [ ] 7 Obra (detalhe)
- [ ] 8 Contas
- [ ] 9 Mais
- [ ] 10 Metas
- [ ] 11 Sócios
- [ ] 12 Extrato
- [ ] 13 Relatório do mês (+ CSV)
- [ ] 14 Ajustes (convite pelo WhatsApp, categorias, contas fixas)
- [ ] Realtime: listas atualizam quando o outro sócio lança

## Publicar (precisa do Fernando)
- [ ] Criar projeto no Supabase (plano grátis), aplicar a migration, desligar "Confirm email" em Auth > Providers > Email
- [ ] Preencher VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY na Vercel
- [ ] Teste de pronto do BRIEF.md com 2 contas

## Prompt para continuar no Codex (cole como está)
```
Objetivo: continuar o Zelus Financeiro a partir de onde parou.
Contexto — leia só: AGENTS.md, BRIEF.md, ESTADO.md, PROXIMOS-PASSOS.md, MAPA.md, src/estilo/tokens.css, src/dominio/ e os arquivos da tela da vez.
Faça: os itens não marcados de PROXIMOS-PASSOS.md, na ordem, um commit por item, marcando [x] e atualizando ESTADO.md ao fim de cada um.
Design: a direção já está decidida em tokens.css e BRIEF.md. NÃO gere alternativas nem rode ideate. Minimalista, sem cards em volta de tudo, sem emoji, sem gradiente; hierarquia por tamanho e peso da fonte.
Ferramentas: context7 (Supabase, React Router); $impeccable polish e harden em cada tela; $mobile-native; $animate só na folha Lançar e no aviso "Lançado"; $break-ui com R$ 1.250.000,00, nomes longos e campos vazios; $impeccable audit no fim.
Conferência: 390px e 1280px no navegador embutido; prints em entrega/prints/<tela>.png.
Pronto quando: o critério "Pronto quando" do BRIEF.md passa; cole comando e saída de typecheck, test e build.
Plano já aprovado; não refaça brainstorm.
```
