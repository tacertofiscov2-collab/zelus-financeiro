import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Layout } from '../componentes/Layout'
import { Botao } from '../componentes/Botao'
import { Campo } from '../componentes/Campo'
import { Folha } from '../componentes/Folha'
import { useLoja } from '../estado/Loja'
import { textoDoErro } from '../dados/mensagens'
import { temSupabase } from '../dados/supabase'
import { APP } from '../dados/app'

const email = z.email('Confira o e-mail.')

// Abrir o app sem estar logado cai aqui: e-mail e senha de cada pessoa.
export function Entrar() {
  const { entrar } = useLoja()
  const navegar = useNavigate()
  const [valor, setValor] = useState({ email: '', senha: '' })
  const [erros, setErros] = useState<{ email?: string; senha?: string; geral?: string }>({})
  const [enviando, setEnviando] = useState(false)
  const [esqueci, setEsqueci] = useState(false)

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const limpo = { email: valor.email.trim().toLowerCase(), senha: valor.senha }
    const novos = {
      email: !limpo.email ? 'Escreva o e-mail.' : email.safeParse(limpo.email).success ? undefined : 'Confira o e-mail.',
      senha: limpo.senha ? undefined : 'Digite a senha.',
    }
    setErros(novos)
    if (novos.email || novos.senha) return
    setEnviando(true)
    try {
      await entrar(limpo.email, limpo.senha)
    } catch (erro) {
      setErros({ geral: textoDoErro(erro) })
      setEnviando(false)
    }
  }

  return (
    <Layout abas={false}>
      <div className="flex min-h-full flex-col px-6 pt-[max(env(safe-area-inset-top),16px)] pb-[max(env(safe-area-inset-bottom),16px)]">
        <form onSubmit={enviar} noValidate className="flex flex-1 flex-col justify-center py-4 [@media(max-height:600px)]:py-2">
          <img src="/marca/logo.svg" alt="Zelus Planejados" className="size-[min(112px,15dvh)] self-center" />
          <h1 className="mt-5 text-center font-titulo text-[28px] leading-tight [@media(max-height:600px)]:mt-3">Financeiro da Zelus</h1>
          <div className="mt-7 flex flex-col gap-4 [@media(max-height:600px)]:mt-5">
            <Campo rotulo="E-mail" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={valor.email} onChange={(e) => setValor((v) => ({ ...v, email: e.target.value }))} erro={erros.email} />
            <Campo rotulo="Senha" type="password" autoComplete="current-password" value={valor.senha} onChange={(e) => setValor((v) => ({ ...v, senha: e.target.value }))} erro={erros.senha} />
          </div>
          {erros.geral ? <p role="alert" className="mt-4 text-[15px] text-erro">{erros.geral}</p> : null}
          <Botao type="submit" carregando={enviando} className="mt-6">Entrar</Botao>
          {temSupabase && APP.recuperarSenhaPorEmail ? <Botao variante="texto" className="mt-1 self-center" onClick={() => setEsqueci(true)}>Esqueci a senha</Botao> : null}
        </form>
        <div className="flex flex-col gap-1">
          <Botao variante="secundario" onClick={() => navegar('/criar-conta')}>Criar conta</Botao>
          <Botao variante="texto" className="self-center" onClick={() => navegar('/exemplo')}>Ver com dados de exemplo</Botao>
        </div>
      </div>
      <Folha aberta={esqueci} fechar={() => setEsqueci(false)} titulo="Esqueci a senha">
        {esqueci ? <RecuperarSenha inicial={valor.email.trim().toLowerCase()} fechar={() => setEsqueci(false)} /> : null}
      </Folha>
    </Layout>
  )
}

function RecuperarSenha({ inicial, fechar }: { inicial: string; fechar: () => void }) {
  const { pedirNovaSenha } = useLoja()
  const [endereco, setEndereco] = useState(inicial)
  const [erro, setErro] = useState<string>()
  const [enviado, setEnviado] = useState(false)
  const [enviando, setEnviando] = useState(false)

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const limpo = endereco.trim().toLowerCase()
    if (!email.safeParse(limpo).success) {
      setErro(limpo ? 'Confira o e-mail.' : 'Escreva o e-mail.')
      return
    }
    setErro(undefined)
    setEnviando(true)
    try {
      await pedirNovaSenha(limpo)
      setEnviado(true)
    } catch (falha) {
      setErro(textoDoErro(falha))
    } finally {
      setEnviando(false)
    }
  }

  if (enviado) {
    return (
      <div className="flex flex-col gap-6 pt-1">
        <p className="text-texto-suave">Se houver conta com {endereco.trim().toLowerCase()}, chega um e-mail com o link para criar a senha nova.</p>
        <Botao onClick={fechar}>Entendi</Botao>
      </div>
    )
  }
  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-6 pt-1">
      <Campo rotulo="E-mail da sua conta" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={endereco} onChange={(e) => setEndereco(e.target.value)} erro={erro} />
      <Botao type="submit" carregando={enviando}>Enviar link</Botao>
    </form>
  )
}
