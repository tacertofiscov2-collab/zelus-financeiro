type PedidoInstalacao = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

const chave = 'zelus:instalacao-vista'
let pedidoGuardado: PedidoInstalacao | null = null
let vista = false

export function marcarInstalacaoVista() {
  vista = true
  try { localStorage.setItem(chave, '1') } catch { /* navegador sem armazenamento */ }
}

export function instalacaoVista() {
  try { return vista || localStorage.getItem(chave) === '1' } catch { return vista }
}

export function ouvirInstalacao() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    pedidoGuardado = e as PedidoInstalacao
    window.dispatchEvent(new Event('zelus:instalacao'))
  })
  window.addEventListener('appinstalled', () => {
    pedidoGuardado = null
    marcarInstalacaoVista()
    window.dispatchEvent(new Event('zelus:instalacao'))
  })
}

export function instalacao() {
  const instalado = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const evento = pedidoGuardado
  const pedido = evento ? async () => {
    pedidoGuardado = null
    await evento.prompt()
    if ((await evento.userChoice).outcome === 'accepted') marcarInstalacaoVista()
  } : null
  return { instalado, ios, pedido }
}
