// Instalação do PWA: guarda o pedido do Chrome/Android para usar no botão "Instalar".

type PedidoInstalacao = Event & { prompt: () => Promise<void>; userChoice: Promise<unknown> }

let pedidoGuardado: PedidoInstalacao | null = null

export function ouvirInstalacao() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    pedidoGuardado = e as PedidoInstalacao
  })
  window.addEventListener('appinstalled', () => { pedidoGuardado = null })
}

export function instalacao() {
  const instalado = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
  const pedido = pedidoGuardado
    ? async () => {
        await pedidoGuardado?.prompt()
        pedidoGuardado = null
      }
    : null
  return { instalado, ios, pedido }
}
