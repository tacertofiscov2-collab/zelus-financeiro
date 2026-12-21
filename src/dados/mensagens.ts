import { ErroAcesso } from './repositorio'

// Texto para cada motivo de erro de login, convite ou gravação.
export const TEXTO_EMPRESA_CHEIA = 'Esta empresa já tem os 2 sócios.'

export function textoDoErro(erro: unknown): string {
  const motivo = erro instanceof ErroAcesso ? erro.motivo : 'falhou'
  return {
    ja_existe: 'Este e-mail já tem conta. Entre com ele.',
    nao_confere: 'E-mail ou senha não conferem.',
    convite_invalido: 'Convite não encontrado. Confira o código com quem mandou o convite.',
    empresa_completa: TEXTO_EMPRESA_CHEIA,
    sem_permissao: 'Sua sessão acabou. Entre de novo.',
    sem_internet: 'Sem internet. Confira a conexão e tente de novo.',
    ja_lancada: 'Esta conta já foi lançada neste mês.',
    falhou: 'Não deu para continuar agora. Tente de novo.',
  }[motivo]
}
