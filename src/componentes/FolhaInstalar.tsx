import { useEffect, useState } from 'react'
import { Share } from 'lucide-react'
import { instalacao, instalacaoVista, marcarInstalacaoVista } from '../dados/instalacao'
import { Botao } from './Botao'
import { Folha } from './Folha'

export function InstalacaoInicial() {
  const [aberta, setAberta] = useState(() => !instalacao().instalado && !instalacaoVista())
  useEffect(() => { if (aberta) marcarInstalacaoVista() }, [aberta])
  return <FolhaInstalar aberta={aberta} fechar={() => setAberta(false)} />
}

export function FolhaInstalar({ aberta, fechar }: { aberta: boolean; fechar: () => void }) {
  const dispensar = () => {
    marcarInstalacaoVista()
    fechar()
  }
  return (
    <Folha aberta={aberta} fechar={dispensar} titulo="Coloque o Zelus na tela inicial">
      {aberta ? <Instrucoes fechar={dispensar} /> : null}
    </Folha>
  )
}

function Instrucoes({ fechar }: { fechar: () => void }) {
  const [iphone, setIphone] = useState(() => instalacao().ios)
  const [info, setInfo] = useState(instalacao)
  const [erro, setErro] = useState(false)
  useEffect(() => {
    const atualizar = () => setInfo(instalacao())
    window.addEventListener('zelus:instalacao', atualizar)
    return () => window.removeEventListener('zelus:instalacao', atualizar)
  }, [])

  return (
    <div className="flex flex-col gap-4 pt-2">
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Aparelho">
        <Botao variante={iphone ? 'secundario' : 'principal'} aria-pressed={!iphone} onClick={() => setIphone(false)}>Android</Botao>
        <Botao variante={iphone ? 'principal' : 'secundario'} aria-pressed={iphone} onClick={() => setIphone(true)}>iPhone</Botao>
      </div>
      {info.instalado ? <p>O app já está instalado neste aparelho.</p> : iphone ? (
        <ol className="list-decimal space-y-2 pl-5">
          <li>No Safari, toque em Compartilhar <Share className="inline size-4" aria-hidden />.</li>
          <li>Toque em Adicionar à Tela de Início.</li>
          <li>Toque em Adicionar.</li>
        </ol>
      ) : info.pedido && !erro ? (
        <Botao onClick={async () => { try { await info.pedido?.(); fechar() } catch { setErro(true) } }}>Instalar</Botao>
      ) : <p>No Chrome, toque nos três pontinhos e escolha “Adicionar à tela inicial”.</p>}
      <Botao variante="texto" onClick={fechar}>Agora não</Botao>
    </div>
  )
}
