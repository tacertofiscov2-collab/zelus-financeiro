import { useAviso } from './Avisos'
import { Folha } from './Folha'
import { linkDoConvite } from '../dados/convite'
import type { Empresa } from '../dados/tipos'
import { Botao } from './Botao'

export function BotoesConvite({ link, codigo, empresa, aoMandar, aviso }: { link: string; codigo: string; empresa: string; aoMandar?: () => void; aviso: (t: string) => void }) {
  const texto = `Entre na ${empresa} no Financeiro da Zelus: ${link}`
  const compartilhar = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ text: texto })
        aoMandar?.()
        return
      } catch (e) {
        if ((e as Error).name === 'AbortError') return
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener')
    aoMandar?.()
  }
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link)
      aviso('Link copiado')
      aoMandar?.()
    } catch {
      aviso('Não deu para copiar. Segure o link para copiar.')
    }
  }
  return (
    <div className="mt-6 flex flex-col gap-3">
      <div className="flex items-baseline justify-between rounded-md border border-borda bg-superficie px-4 py-3">
        <span className="text-[15px] text-texto-suave">Código do convite</span>
        <span className="numeros text-[17px] font-semibold tracking-[0.12em] select-all" data-codigo>{codigo}</span>
      </div>
      <Botao onClick={() => void compartilhar()}>Enviar convite</Botao>
      <Botao variante="secundario" onClick={() => void copiar()}>Copiar link</Botao>
    </div>
  )
}

export function FolhaConvite({ empresa, aberta, fechar }: { empresa: Empresa; aberta: boolean; fechar: () => void }) {
  const aviso = useAviso()
  return (
    <Folha aberta={aberta} fechar={fechar} titulo="Convidar quem lança com você">
      <p className="pt-1 text-texto-suave">Mande o link. Ele cria a conta dele e entra na {empresa.nome}.</p>
      <BotoesConvite link={linkDoConvite(empresa.codigoConvite)} codigo={empresa.codigoConvite} empresa={empresa.nome} aviso={aviso} />
    </Folha>
  )
}
