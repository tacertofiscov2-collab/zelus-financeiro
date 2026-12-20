// Dados do produto.
export const APP = {
  nome: 'Zelus Financeiro',
  nomeCurto: 'Zelus',
  empresa: 'Zelus Planejados',
  promessa: 'Entradas e saídas da Zelus Planejados, lançadas em segundos.',
  responsavel: 'Zelus Planejados',
  documento: '', // CNPJ, se houver
  cidade: 'Brasil',
  contato: '', // e-mail de contato da empresa
  atualizadoEm: '20/12/2026', // data da política de privacidade
  // "Esqueci a senha" manda e-mail. O e-mail padrão do Supabase só entrega para a equipe do projeto;
  // ligar quando houver um serviço de e-mail próprio (SMTP) configurado no Supabase.
  recuperarSenhaPorEmail: false,
} as const
