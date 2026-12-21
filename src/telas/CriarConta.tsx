import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Layout, Voltar } from '../componentes/Layout'
import { Botao } from '../componentes/Botao'
import { Campo } from '../componentes/Campo'
import { useLoja } from '../estado/Loja'
import { lerConvite } from '../dados/convite'
import { ErroAcesso, type Convite } from '../dados/repositorio'
import { textoDoErro } from '../dados/mensagens'

const esquema = z.object({
  email: z.email('Confira o e-mail.'),
  senha: z.string().min(6, 'A senha precisa de pelo menos 6 caracteres.').max(72, 'Use até 72 caracteres.'),
})

type Erros = { email?: string; senha?: string; geral?: string }

// Cada pessoa cria a própria conta. Quem chegou por convite vê para qual empresa vai entrar.
export function CriarConta() {
  const { criarConta, verConvite } = useLoja()
  const navegar = useNavigate()
  const [valor, setValor] = useState({ email: '', senha: '' })
  const [erros, setErros] = useState<Erros>({})
  const [enviando, setEnviando] = useState(false)
  const [cheia, setCheia] = useState(false)
  const [convite, setConvite] = useState<Convite | null>(null)

  useEffect(() => {
    const codigo = lerConvite()
    if (!codigo) return
    let ativo = true
    verConvite(codigo).then((c) => { if (ativo) setConvite(c) }).catch((erro) => {
      if (ativo && erro instanceof ErroAcesso && erro.motivo === 'empresa_completa') setCheia(true)
    })
    return () => { ativo = false }
  }, [verConvite])

  const mudar = (campo: keyof typeof valor) => (e: ChangeEvent<HTMLInputElement>) => setValor((v) => ({ ...v, [campo]: e.target.value }))

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (cheia) return
    const limpo = { email: valor.email.trim().toLowerCase(), senha: valor.senha }
    const r = esquema.safeParse(limpo)
    if (!r.success) {
      const c = r.error.flatten().fieldErrors
      setErros({ email: limpo.email ? c.email?.[0] : 'Escreva o e-mail.', senha: c.senha?.[0] })
      return
    }
    setErros({})
    setEnviando(true)
    try {
      const nome = limpo.email.split('@')[0].slice(0, 60)
      await criarConta(nome.charAt(0).toUpperCase() + nome.slice(1), limpo.email, limpo.senha)
    } catch (erro) {
      setErros({ geral: textoDoErro(erro) })
      setEnviando(false)
    }
  }

  return (
    <Layout abas={false}>
      <Voltar para="/entrar" />
      <form onSubmit={enviar} noValidate className="flex flex-col px-6 pb-8">
        <h1 className="pt-3 font-titulo text-[30px] leading-tight">Criar conta</h1>
        <p className="mt-2 truncate text-texto-suave">
          {convite ? `Para entrar na ${convite.empresa}, a convite de ${convite.socio}.` : 'Cada pessoa cria a sua, com o próprio e‑mail.'}
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <Campo rotulo="E-mail" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={valor.email} onChange={mudar('email')} erro={erros.email} />
          <Campo rotulo="Senha" type="password" autoComplete="new-password" value={valor.senha} onChange={mudar('senha')} erro={erros.senha} ajuda="Pelo menos 6 caracteres." />
        </div>
        {erros.geral ? <p role="alert" className="mt-4 text-[15px] text-erro">{erros.geral}</p> : null}
        {cheia ? <p role="alert" className="mt-4 text-[15px] text-erro">{textoDoErro(new ErroAcesso('empresa_completa'))}</p> : null}
        <Botao type="submit" disabled={cheia} carregando={enviando} className="mt-6">Criar conta</Botao>
        <Botao variante="texto" className="mt-2 self-center" onClick={() => navegar('/entrar', { replace: true })}>Já tenho conta</Botao>
      </form>
    </Layout>
  )
}
