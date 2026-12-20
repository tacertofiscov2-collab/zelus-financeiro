// Código do convite que chegou pelo link. Fica guardado até a pessoa criar a conta e entrar na empresa.
const CHAVE = 'zelus:convite'

export function guardarConvite(codigo: string) {
  try { localStorage.setItem(CHAVE, codigo.trim().toUpperCase()) } catch { /* sem armazenamento */ }
}

export function lerConvite(): string | null {
  try { return localStorage.getItem(CHAVE) } catch { return null }
}

export function esquecerConvite() {
  try { localStorage.removeItem(CHAVE) } catch { /* sem armazenamento */ }
}

export function linkDoConvite(codigo: string): string {
  return `${window.location.origin}/convite/${codigo}`
}
