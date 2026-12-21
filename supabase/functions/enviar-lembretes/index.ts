import { createClient } from 'npm:@supabase/supabase-js@2.49.4'
import webpush from 'npm:web-push@3.6.7'
import { textoLembrete } from './texto.ts'

type Inscricao = {
  usuario: string
  endpoint: string
  chaves: { p256dh: string; auth: string }
  quantidade: number
  total: number
}

function provedorPush(endpoint: string) {
  try {
    const url = new URL(endpoint)
    if (url.protocol !== 'https:' || url.port || url.username || url.password || url.hash) return false
    return url.hostname === 'fcm.googleapis.com' ||
      url.hostname === 'updates.push.services.mozilla.com' ||
      url.hostname === 'web.push.apple.com' ||
      url.hostname.endsWith('.web.push.apple.com')
  } catch { return false }
}

Deno.serve(async (pedido) => {
  const token = Deno.env.get('LEMBRETES_CRON_TOKEN')
  if (pedido.method !== 'POST' || !token || pedido.headers.get('Authorization') !== `Bearer ${token}`) {
    return new Response(null, { status: 401 })
  }

  const publica = Deno.env.get('VAPID_PUBLIC_KEY')
  const privada = Deno.env.get('VAPID_PRIVATE_KEY')
  const contato = Deno.env.get('VAPID_SUBJECT')
  if (!publica || !privada || !contato) return new Response('VAPID incompleto', { status: 500 })
  webpush.setVapidDetails(contato, publica, privada)

  const banco = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data, error } = await banco.rpc('reservar_lembretes')
  if (error) return new Response('Não deu para reservar os lembretes', { status: 500 })

  let enviados = 0, falhas = 0, removidos = 0
  for (const i of data as Inscricao[]) {
    if (!provedorPush(i.endpoint)) {
      falhas++
      continue
    }
    try {
      await webpush.sendNotification({ endpoint: i.endpoint, keys: i.chaves },
        JSON.stringify(textoLembrete(Number(i.quantidade), Number(i.total))), { TTL: 900, timeout: 10000 })
      enviados++
    } catch (erro) {
      const status = (erro as { statusCode?: number }).statusCode
      if (status === 404 || status === 410) {
        const { error: apagar } = await banco.from('push_inscricoes').delete().eq('usuario', i.usuario).eq('endpoint', i.endpoint)
        if (apagar) falhas++
        else removidos++
      } else falhas++
    }
  }
  return Response.json({ enviados, falhas, removidos }, { status: falhas ? 502 : 200 })
})
