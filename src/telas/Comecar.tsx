import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Layout } from '../componentes/Layout'
import { Botao } from '../componentes/Botao'
import { Campo } from '../componentes/Campo'
import { EntradaValor } from '../componentes/EntradaValor'
import { useAviso } from '../componentes/Avisos'
import { useLoja } from '../estado/Loja'
import { esquecerConvite, guardarConvite, lerConvite, linkDoConvite } from '../dados/convite'
import { hoje } from '../dados/datas'
import { primeiroNome } from '../dados/formatar'
import type { Convite } from '../dados/repositorio'
import { textoDoErro } from '../dados/mensagens'

type Passo = 'empresa' | 'convidar' | 'caixa' | 'extrato'

// Primeiro acesso de cada pessoa. Quem chega primeiro cria a empresa, chama o outro, informa o caixa
// e pode trazer o extrato do banco (dá para pular).
// Quem chega pelo convite só confirma e já cai no teclado.
export function Comecar() {
  const { conta, carregado, empresa } = useLoja()
  const navegar = useNavigate()
  const [passo, setPasso] = useState<Passo>('empresa')
  const [criando, setCriando] = useState(false) // criou a empresa agora: segue para convite e caixa

  if (!conta) return <Navigate to="/entrar" replace />
  if (!carregado) return <div className="h-dvh bg-fundo" aria-busy="true" />
  if (empresa && !criando) return <Navigate to="/" replace />

  const concluir = () => navegar('/', { replace: true })

  return (
    <Layout abas={false}>
      <div className="flex h-full flex-col px-6 pt-[max(env(safe-area-inset-top),24px)] pb-[max(env(safe-area-inset-bottom),16px)]">
        {passo === 'empresa' ? <PassoEmpresa antesDeCriar={() => setCriando(true)} criou={() => setPasso('convidar')} falhou={() => setCriando(false)} /> : null}
        {passo === 'convidar' ? <PassoConvidar avancar={() => setPasso('caixa')} /> : null}
        {passo === 'caixa' ? <PassoCaixa concluir={() => setPasso('extrato')} /> : null}
        {passo === 'extrato' ? <PassoExtrato trazer={() => navegar('/importar', { replace: true })} pular={concluir} /> : null}
      </div>
    </Layout>
  )
}

function PassoEmpresa({ antesDeCriar, criou, falhou }: { antesDeCriar: () => void; criou: () => void; falhou: () => void }) {
  const { conta, criarEmpresa, entrarNaEmpresa, verConvite, sair } = useLoja()
  const [convite, setConvite] = useState<(Convite & { codigo: string }) | null>(null)
  const [buscando, setBuscando] = useState(() => Boolean(lerConvite()))
  const [digitandoCodigo, setDigitandoCodigo] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [nomeEmpresa, setNomeEmpresa] = useState('')
  const [erro, setErro] = useState<{ campo?: string; geral?: string }>({})
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    const guardado = lerConvite()
    if (!guardado) return
    let ativo = true
    verConvite(guardado)
      .then((c) => { if (ativo) { setConvite(c ? { ...c, codigo: guardado } : null); if (!c) esquecerConvite() } })
      .catch(() => {})
      .finally(() => { if (ativo) setBuscando(false) })
    return () => { ativo = false }
  }, [verConvite])

  const nome = primeiroNome(conta?.nome ?? '')

  const procurarCodigo = async (e: FormEvent) => {
    e.preventDefault()
    const limpo = codigo.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
    if (limpo.length < 6) {
      setErro({ campo: 'Confira o código.' })
      return
    }
    setEnviando(true)
    try {
      const c = await verConvite(limpo)
      if (!c) setErro({ campo: 'Convite não encontrado. Confira o código com quem mandou o convite.' })
      else {
        guardarConvite(limpo)
        setConvite({ ...c, codigo: limpo })
        setDigitandoCodigo(false)
        setErro({})
      }
    } catch (falha) {
      setErro({ geral: textoDoErro(falha) })
    } finally {
      setEnviando(false)
    }
  }

  const entrarNela = async (e: FormEvent) => {
    e.preventDefault()
    if (!convite) return
    setEnviando(true)
    try {
      esquecerConvite()
      await entrarNaEmpresa(convite.codigo)
    } catch (falha) {
      guardarConvite(convite.codigo)
      setErro({ geral: textoDoErro(falha) })
      setEnviando(false)
    }
  }

  const criar = async (e: FormEvent) => {
    e.preventDefault()
    if (!nomeEmpresa.trim()) {
      setErro({ campo: 'Escreva o nome da empresa.' })
      return
    }
    setEnviando(true)
    antesDeCriar()
    try {
      await criarEmpresa(nomeEmpresa.trim())
      criou()
    } catch (falha) {
      falhou()
      setErro({ geral: textoDoErro(falha) })
      setEnviando(false)
    }
  }

  if (buscando) return null

  const rodape = (
    <Botao variante="texto" className="mt-2 self-center" onClick={() => void sair()}>Sair da conta</Botao>
  )

  if (convite) {
    return (
      <form onSubmit={entrarNela} noValidate className="flex flex-1 flex-col">
        <h1 className="pt-4 font-titulo text-[30px] leading-tight">Entrar na {convite.empresa}</h1>
        <p className="mt-2 text-texto-suave">Convite de {convite.socio}. Você lança no seu nome e vê os números da empresa toda.</p>
        {erro.geral ? <p role="alert" className="mt-4 text-[15px] text-erro">{erro.geral}</p> : null}
        <div className="mt-auto flex flex-col pt-8">
          <Botao type="submit" carregando={enviando}>Entrar na empresa</Botao>
          <Botao variante="texto" className="mt-2 self-center" onClick={() => { esquecerConvite(); setConvite(null); setErro({}) }}>Não é esta empresa</Botao>
        </div>
      </form>
    )
  }

  if (digitandoCodigo) {
    return (
      <form onSubmit={procurarCodigo} noValidate className="flex flex-1 flex-col">
        <h1 className="pt-4 font-titulo text-[30px] leading-tight">Código do convite</h1>
        <p className="mt-2 text-texto-suave">Está no fim do link que mandaram para você.</p>
        <div className="mt-7">
          <Campo rotulo="Código" autoCapitalize="characters" autoComplete="off" value={codigo} onChange={(e) => setCodigo(e.target.value)} erro={erro.campo} maxLength={12} />
        </div>
        {erro.geral ? <p role="alert" className="mt-4 text-[15px] text-erro">{erro.geral}</p> : null}
        <div className="mt-auto flex flex-col pt-8">
          <Botao type="submit" carregando={enviando}>Continuar</Botao>
          <Botao variante="texto" className="mt-2 self-center" onClick={() => { setDigitandoCodigo(false); setErro({}) }}>Voltar</Botao>
        </div>
      </form>
    )
  }

  return (
    <form onSubmit={criar} noValidate className="flex flex-1 flex-col">
      <h1 className="pt-4 font-titulo text-[30px] leading-tight">{nome ? `Olá, ${nome}` : 'Sua empresa'}</h1>
      <p className="mt-2 text-texto-suave">Crie a empresa. Depois é só mandar o convite para quem lança com você.</p>
      <div className="mt-7 flex flex-col gap-4">
        <Campo rotulo="Nome da empresa" autoCapitalize="words" value={nomeEmpresa} onChange={(e) => setNomeEmpresa(e.target.value)} erro={erro.campo} maxLength={80} />
      </div>
      {erro.geral ? <p role="alert" className="mt-4 text-[15px] text-erro">{erro.geral}</p> : null}
      <div className="mt-auto flex flex-col gap-3 pt-8">
        <Botao type="submit" carregando={enviando}>Criar empresa</Botao>
        <Botao variante="secundario" onClick={() => { setDigitandoCodigo(true); setErro({}) }}>Tenho um convite</Botao>
        {rodape}
      </div>
    </form>
  )
}

function PassoConvidar({ avancar }: { avancar: () => void }) {
  const { empresa } = useLoja()
  const aviso = useAviso()
  const [mandou, setMandou] = useState(false)
  if (!empresa) return null
  const link = linkDoConvite(empresa.codigoConvite)
  return (
    <div className="flex flex-1 flex-col">
      <h1 className="pt-4 font-titulo text-[30px] leading-tight">Chame quem lança com você</h1>
      <p className="mt-2 text-texto-suave">Mande o link. Ele cria a conta dele e entra na {empresa.nome}.</p>
      <BotoesConvite link={link} codigo={empresa.codigoConvite} empresa={empresa.nome} aoMandar={() => setMandou(true)} aviso={aviso} />
      <div className="mt-auto flex flex-col pt-8">
        <Botao variante={mandou ? 'principal' : 'texto'} className={mandou ? '' : 'self-center'} onClick={avancar}>{mandou ? 'Continuar' : 'Fazer isso depois'}</Botao>
      </div>
    </div>
  )
}

// Enviar pelo menu de compartilhar do celular (WhatsApp etc.) ou copiar o link. Também usado em Ajustes.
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

function PassoCaixa({ concluir }: { concluir: () => void }) {
  const { empresa, salvarEmpresa } = useLoja()
  const [valor, setValor] = useState(0)
  const [enviando, setEnviando] = useState(false)
  const salvar = async () => {
    if (!empresa) return
    setEnviando(true)
    const ok = await salvarEmpresa({ nome: empresa.nome, saldoInicial: { valor, data: hoje() } })
    setEnviando(false)
    if (ok) concluir()
  }
  return (
    <div className="flex min-h-0 flex-auto flex-col">
      <h1 className="pt-4 baixa:pt-2 font-titulo text-[30px] leading-tight">Quanto a {empresa?.nome ?? 'empresa'} tem em caixa hoje?</h1>
      <p className="mt-2 text-texto-suave">O que tem no banco e em dinheiro, hoje. É a partir daqui que o app conta o caixa.</p>
      <EntradaValor aoMudar={setValor} />
      <div className="flex flex-col gap-1 pt-3">
        <Botao onClick={() => void salvar()} carregando={enviando}>Concluir</Botao>
        <Botao variante="texto" onClick={concluir} className="self-center">Pular</Botao>
      </div>
    </div>
  )
}

// Opcional: trazer o que já passou pelo extrato do banco (o que foi antes do caixa de hoje fica só como histórico).
function PassoExtrato({ trazer, pular }: { trazer: () => void; pular: () => void }) {
  return (
    <div className="flex flex-1 flex-col">
      <h1 className="pt-4 font-titulo text-[30px] leading-tight">Trazer o extrato do banco?</h1>
      <p className="mt-2 text-texto-suave">Os lançamentos que já passaram entram de uma vez, e você confere antes.</p>
      <div className="mt-auto flex flex-col gap-1 pt-8">
        <Botao onClick={trazer}>Trazer o extrato do banco</Botao>
        <Botao variante="texto" className="self-center" onClick={pular}>Pular</Botao>
      </div>
    </div>
  )
}
