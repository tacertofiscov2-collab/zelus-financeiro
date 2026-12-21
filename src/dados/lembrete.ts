import { sb, temSupabase } from './supabase'

const vapid = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined
export const HORA_PADRAO = '18:00'

export function permiteLembrete() {
  return 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window
}

async function inscricaoAtual() {
  const registro = await navigator.serviceWorker.getRegistration()
  return registro ? registro.pushManager.getSubscription() : null
}

export async function lerLembrete(usuario: string) {
  if (!temSupabase || !permiteLembrete()) return null
  const inscricao = await inscricaoAtual()
  if (!inscricao) return null
  const { data, error } = await sb().from('push_inscricoes').select('horario, ligado')
    .eq('usuario', usuario).eq('endpoint', inscricao.endpoint).maybeSingle()
  if (error) throw error
  return data ? { horario: String(data.horario).slice(0, 5), ligado: Boolean(data.ligado) && Notification.permission === 'granted' } : null
}

export async function salvarLembrete(usuario: string, empresa: string, horario: string, ligado: boolean, pedirPermissao = false) {
  if (!permiteLembrete()) throw new Error('Este navegador não oferece lembretes.')
  if (!temSupabase || !vapid) throw new Error('Os lembretes ainda não estão configurados.')
  if (ligado && Notification.permission !== 'granted') {
    if (!pedirPermissao || await Notification.requestPermission() !== 'granted') {
      throw new Error('Permita notificações nos ajustes do navegador.')
    }
  }
  let inscricao = await inscricaoAtual()
  if (ligado && !inscricao) {
    const registro = await navigator.serviceWorker.getRegistration()
    if (!registro?.active) throw new Error('Recarregue o app para ativar os lembretes.')
    inscricao = await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapid })
  }
  if (!inscricao) return
  const { endpoint, keys } = inscricao.toJSON()
  const { error } = await sb().from('push_inscricoes').upsert({
    usuario, empresa, endpoint, chaves: keys, horario, ligado, atualizado_em: new Date().toISOString(),
  }, { onConflict: 'usuario,endpoint' })
  if (error) throw new Error('Não deu para salvar o lembrete. Tente de novo.')
}

export async function desligarLembreteAoSair(usuario: string) {
  if (!temSupabase || !permiteLembrete()) return
  const inscricao = await inscricaoAtual()
  if (!inscricao) return
  // Revoga a entrega neste navegador mesmo se a conexão com o banco cair.
  if (!await inscricao.unsubscribe()) throw new Error('Não deu para desativar os lembretes neste aparelho.')
  await sb().from('push_inscricoes').delete().eq('usuario', usuario).eq('endpoint', inscricao.endpoint)
}
