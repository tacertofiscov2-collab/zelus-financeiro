# Decisões

Uma decisão por bloco. Curto.

## 001 — Stack do template
Decisão: Vite + React + TypeScript + Tailwind, PWA, Vercel; dados no aparelho até o MVP precisar de banco (aí Supabase).
Por quê: padrão do acervo (skill stack-padrao); todo projeto igual, o que se aprende em um serve para os outros.

## 18/12/2026 — Base do Zelus Financeiro
- Login por e-mail + senha (Supabase Auth, grátis). Confirmação de e-mail DESLIGADA (o plano grátis limita envios); "Esqueci a senha" usa e-mail.
- Entrada na empresa: o 1º sócio cria a empresa (RPC criar_empresa) e gera um código de convite de 6 caracteres (gerar_convite, vale 7 dias); o 2º entra com aceitar_convite. Não há cadastro de empresa por outra via.
- Imposto não é calculado: se pagarem, lançam como gasto na categoria "Impostos".
- Gasto pago do bolso do sócio não sai do caixa; vira dívida da empresa com ele até um lançamento "reembolso".
- Regime de caixa para o resultado do mês (conta quando o dinheiro entra/sai).
- Visual: preto do logo como destaque único; bege só na tela de entrar e no ícone; verde só para dinheiro que entrou; vermelho só para atraso.

### Passo a passo do Supabase (Fernando)
1. supabase.com → New project (plano Free), região São Paulo.
2. SQL Editor → colar e rodar `supabase/migrations/0001_zelus.sql`.
3. Authentication → Providers → Email: desligar "Confirm email".
4. Project Settings → API: copiar URL e anon key para VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY (.env.local e Vercel).
