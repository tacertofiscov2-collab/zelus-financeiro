# IA

- Chamada de IA **só no servidor** (Edge Function do Supabase ou rota de API da Vercel). Nunca chave de API no navegador.
- Prompts ficam em `src/ia/prompts/`, um arquivo por tarefa, com o texto e o formato de resposta esperado.
- Modelo barato por padrão; modelo caro só onde a qualidade exige.
- Limite de uso por usuário (o custo de IA entra na conta da skill modelo-negocio).
- Integração ainda simulada: marcar com `// MOCK:`.
