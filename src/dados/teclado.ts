// Lógica do teclado de valor: números, vírgula, 000 e apagar (sem conta).
// O valor é guardado como texto do jeito que foi digitado ("1480,5"); em centavos sai por centavosDe.

export type Tecla = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '000' | ',' | 'apagar' | 'limpar'

const MAX_INTEIROS = 9

export function teclar(valor: string, tecla: Tecla): string {
  const [inteiros, decimais] = valor.split(',')
  const temVirgula = valor.includes(',')

  if (tecla === 'limpar') return ''
  if (tecla === 'apagar') return valor.slice(0, -1)
  if (tecla === ',') {
    if (temVirgula) return valor
    return valor === '' ? '0,' : `${valor},`
  }
  if (tecla === '000') {
    if (valor === '' || valor === '0' || temVirgula) return valor
    if (inteiros.length + 3 > MAX_INTEIROS) return valor
    return `${valor}000`
  }
  // dígito
  if (temVirgula) {
    if ((decimais ?? '').length >= 2) return valor
    return valor + tecla
  }
  if (valor === '0') return tecla
  if (inteiros.length >= MAX_INTEIROS) return valor
  return valor + tecla
}

export function centavosDe(valor: string): number {
  if (valor === '') return 0
  const [inteiros, decimais = ''] = valor.split(',')
  const centavos = (decimais + '00').slice(0, 2)
  return Number(inteiros || '0') * 100 + Number(centavos)
}

export function deCentavos(centavos: number): string {
  if (centavos <= 0) return ''
  const inteiros = Math.floor(centavos / 100)
  const resto = centavos % 100
  return resto === 0 ? String(inteiros) : `${inteiros},${String(resto).padStart(2, '0')}`
}

// "1480,5" → "1.480,5" (mostra exatamente o que foi digitado).
export function exibirNumero(valor: string): string {
  const numero = valor === '' ? '0' : valor
  const [inteiros, decimais] = numero.split(',')
  const comPontos = (inteiros || '0').replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return numero.includes(',') ? `${comPontos},${decimais ?? ''}` : comPontos
}
