self.addEventListener('push', (evento) => {
  let dados
  try { dados = evento.data?.json() } catch { return }
  if (typeof dados?.texto !== 'string') return
  const rota = dados.rota === '/empresa/proximos' ? '/empresa/proximos' : '/'
  evento.waitUntil(self.registration.showNotification('Zelus Financeiro', {
    body: dados.texto,
    icon: '/icons/icon-192.png',
    tag: 'zelus-lembrete',
    data: { rota },
  }))
})

self.addEventListener('notificationclick', (evento) => {
  evento.notification.close()
  const rota = evento.notification.data?.rota === '/empresa/proximos' ? '/empresa/proximos' : '/'
  const destino = new URL(rota, self.location.origin).href
  evento.waitUntil((async () => {
    const janelas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const existente = janelas.find((janela) => janela.url === destino)
    if (existente) return existente.focus()
    if (janelas[0]) {
      const aberta = await janelas[0].navigate(destino)
      if (aberta) return aberta.focus()
    }
    return self.clients.openWindow(destino)
  })())
})
