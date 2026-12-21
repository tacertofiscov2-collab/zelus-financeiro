import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Layout } from '../componentes/Layout'
import { Botao } from '../componentes/Botao'
import { useLoja } from '../estado/Loja'
import { esquecerConvite, guardarConvite } from '../dados/convite'
import { ErroAcesso, type Convite as DadosConvite } from '../dados/repositorio'
import { TEXTO_EMPRESA_CHEIA } from '../dados/mensagens'

// Link que uma pessoa manda para a outra: /convite/CODIGO.
export function Convite() {
  const { codigo = '' } = useParams()
  const { conta, carregado, empresa, verConvite } = useLoja()
  const navegar = useNavigate()
  const [resultado, setConvite] = useState<DadosConvite | 'cheia' | null | undefined>(undefined)

  const cheia = resultado === 'cheia'
  const convite = cheia ? null : resultado

  useEffect(() => {
    let ativo = true
    verConvite(codigo)
      .then((c) => {
        if (!ativo) return
        if (c) guardarConvite(codigo)
        else esquecerConvite()
        setConvite(c)
      })
      .catch((erro) => {
        if (!ativo) return
        if (erro instanceof ErroAcesso && erro.motivo === 'empresa_completa') {
          esquecerConvite()
          setConvite('cheia')
        } else setConvite(null)
      })
    return () => { ativo = false }
  }, [codigo, verConvite])

  if (resultado !== undefined && !cheia && conta && carregado && empresa) return <Navigate to="/" replace />
  if (convite === undefined || (conta && !carregado && !cheia)) return <div className="h-dvh bg-fundo" aria-busy="true" />
  if (conta && convite) return <Navigate to="/" replace />

  return (
    <Layout abas={false}>
      <div className="flex min-h-full flex-col px-6 pt-[max(env(safe-area-inset-top),16px)] pb-[max(env(safe-area-inset-bottom),16px)]">
        <div className="flex flex-1 flex-col justify-center gap-6 py-6">
          <img src="/marca/logo.svg" alt="Zelus Planejados" className="size-[min(112px,15dvh)] self-center" />
          {cheia ? (
            <h1 className="text-center font-titulo text-[28px] leading-tight">{TEXTO_EMPRESA_CHEIA}</h1>
          ) : convite ? (
            <div className="text-center">
              <h1 className="font-titulo text-[28px] leading-tight truncate">{convite.socio} chamou você para a {convite.empresa}</h1>
              <p className="mx-auto mt-3 max-w-[320px] text-texto-suave">Crie a sua conta com o seu e‑mail. Vocês veem os mesmos números da empresa e cada um lança no próprio nome.</p>
            </div>
          ) : (
            <div className="text-center">
              <h1 className="font-titulo text-[28px] leading-tight">Convite não encontrado</h1>
              <p className="mx-auto mt-3 max-w-[320px] text-texto-suave">O link pode estar incompleto ou a empresa já tem as duas pessoas. Peça um link novo a quem convidou você.</p>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-3">
          {convite ? (
            <>
              <Botao onClick={() => navegar('/criar-conta')}>Criar minha conta</Botao>
              <Botao variante="secundario" onClick={() => navegar('/entrar')}>Já tenho conta</Botao>
            </>
          ) : (
            <Botao onClick={() => navegar(conta ? '/' : '/entrar', { replace: true })}>{conta ? 'Continuar' : 'Ir para o login'}</Botao>
          )}
        </div>
      </div>
    </Layout>
  )
}
