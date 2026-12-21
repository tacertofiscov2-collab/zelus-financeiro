import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Layout } from '../componentes/Layout'
import { Botao } from '../componentes/Botao'
import { Campo } from '../componentes/Campo'
import { useAviso } from '../componentes/Avisos'
import { useLoja } from '../estado/Loja'
import { textoDoErro } from '../dados/mensagens'

// Aberta pelo link do e-mail "Esqueci a senha". O link já entra na conta; aqui só cria a senha nova.
export function NovaSenha() {
  const { conta, trocarSenha } = useLoja()
  const navegar = useNavigate()
  const aviso = useAviso()
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string>()
  const [enviando, setEnviando] = useState(false)

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (senha.length < 6) {
      setErro('A senha precisa de pelo menos 6 caracteres.')
      return
    }
    setErro(undefined)
    setEnviando(true)
    try {
      await trocarSenha(senha)
      navegar('/', { replace: true })
      aviso('Senha nova salva')
    } catch (falha) {
      setErro(textoDoErro(falha))
      setEnviando(false)
    }
  }

  return (
    <Layout abas={false}>
      <div className="flex flex-col px-6 pt-[max(env(safe-area-inset-top),24px)] pb-8">
        {conta ? (
          <form onSubmit={enviar} noValidate className="flex flex-col">
            <h1 className="pt-4 font-titulo text-[30px] leading-tight">Senha nova</h1>
            <p className="mt-2 truncate text-texto-suave" title={conta.email}>Para {conta.email}.</p>
            <div className="mt-7">
              <Campo rotulo="Senha nova" type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} erro={erro} ajuda="Pelo menos 6 caracteres." />
            </div>
            <Botao type="submit" carregando={enviando} className="mt-7">Salvar senha</Botao>
          </form>
        ) : (
          <div className="flex flex-col">
            <h1 className="pt-4 font-titulo text-[30px] leading-tight">Link vencido</h1>
            <p className="mt-2 text-texto-suave">Este link já foi usado ou passou da validade. Peça outro na tela de entrar, em "Esqueci a senha".</p>
            <Botao className="mt-7" onClick={() => navegar('/entrar', { replace: true })}>Ir para o login</Botao>
          </div>
        )}
      </div>
    </Layout>
  )
}
