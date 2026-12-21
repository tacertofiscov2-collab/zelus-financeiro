import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Layout, Pagina, Titulo } from '../componentes/Layout'
import { Grupo, LinhaLista as Linha, Lista } from '../componentes/Basicos'
import { Folha } from '../componentes/Folha'
import { Botao } from '../componentes/Botao'
import { Campo } from '../componentes/Campo'
import { useAviso } from '../componentes/Avisos'
import { useLoja } from '../estado/Loja'
import { hoje } from '../dados/datas'
import { baixar, gerarPlanilha } from '../dados/planilha'
import { FolhaInstalar } from '../componentes/FolhaInstalar'
import { FolhaConvite } from '../componentes/BotoesConvite'
import { FolhaLembrete } from '../componentes/FolhaLembrete'

type Folhas = 'convite' | 'empresa' | 'perfil' | 'saldo' | 'instalar' | 'lembrete' | 'sair' | null

export function Ajustes() {
  const loja = useLoja()
  const navegar = useNavigate()
  const aviso = useAviso()
  const [folha, setFolha] = useState<Folhas>(null)
  const fechar = () => setFolha(null)
  // Cada conta é de uma pessoa: aqui aparece só quem está logado (a outra pessoa aparece só na Empresa).
  const { empresa, socios, conta, lancamentos, clientes, eu } = loja

  const baixarPlanilha = () => {
    if (lancamentos.length === 0) {
      aviso('Ainda não há lançamentos para baixar')
      return
    }
    baixar(`zelus-lancamentos-${hoje()}.csv`, gerarPlanilha(lancamentos, socios, hoje(), clientes))
  }

  return (
    <Layout>
      <Titulo>Ajustes</Titulo>
      <Pagina className="min-[480px]:gap-5">
        <Grupo titulo="Empresa">
          <Lista>
            <Linha rotulo="Nome" valor={empresa?.nome} abrir={() => setFolha('empresa')} />
            {empresa && socios.length < 2 ? <Linha rotulo="Convidar quem lança com você" abrir={() => setFolha('convite')} /> : null}
          </Lista>
        </Grupo>

        <Grupo titulo="Minha conta">
          <Lista>
            <Linha rotulo="Seu nome" valor={eu?.nome} abrir={() => setFolha('perfil')} />
            <Linha rotulo="E-mail" valor={conta?.email ?? ''} />
            <Linha rotulo="Colocar na tela inicial" abrir={() => setFolha('instalar')} />
            <Linha rotulo="Lembrete" abrir={() => setFolha('lembrete')} />
          </Lista>
        </Grupo>

        <Grupo titulo="Dados">
          <Lista>
            <Linha rotulo="Importar extrato do banco" abrir={() => navegar('/importar')} />
            <Linha rotulo="Baixar planilha" detalhe="Para o contador ou o Excel" abrir={baixarPlanilha} />
          </Lista>
        </Grupo>

        <Lista>
          <Linha rotulo="Privacidade" abrir={() => navegar('/privacidade')} />
          <Linha rotulo="Sair da conta" forte abrir={() => setFolha('sair')} semSeta />
        </Lista>
      </Pagina>

      {empresa && socios.length < 2 ? <FolhaConvite empresa={empresa} aberta={folha === 'convite'} fechar={fechar} /> : null}
      <FolhaEmpresa aberta={folha === 'empresa'} fechar={fechar} />
      <FolhaPerfil aberta={folha === 'perfil'} fechar={fechar} />
      <FolhaInstalar aberta={folha === 'instalar'} fechar={fechar} />
      {conta && empresa ? <FolhaLembrete aberta={folha === 'lembrete'} fechar={fechar} instalar={() => setFolha('instalar')} usuario={conta.id} empresa={empresa.id} /> : null}
      <Folha aberta={folha === 'sair'} fechar={fechar} titulo="Sair da conta?">
        <p className="pt-1 text-texto-suave">Para voltar, entre com o seu e‑mail e a sua senha.</p>
        <div className="flex flex-col gap-3 pt-6">
          <Botao onClick={() => { fechar(); void loja.sair() }}>Sair</Botao>
          <Botao variante="secundario" onClick={fechar}>Cancelar</Botao>
        </div>
      </Folha>
    </Layout>
  )
}

function FolhaEmpresa({ aberta, fechar }: { aberta: boolean; fechar: () => void }) {
  return (
    <Folha aberta={aberta} fechar={fechar} titulo="Nome da empresa">
      {aberta ? <ConteudoEmpresa fechar={fechar} /> : null}
    </Folha>
  )
}

function ConteudoEmpresa({ fechar }: { fechar: () => void }) {
  const { empresa, salvarEmpresa } = useLoja()
  const [nome, setNome] = useState(empresa?.nome ?? '')
  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (!empresa || !nome.trim()) return
    if (await salvarEmpresa({ nome: nome.trim(), saldoInicial: empresa.saldoInicial })) fechar()
  }
  return (
    <form onSubmit={enviar} className="flex flex-col gap-6 pt-3">
      <Campo rotulo="Nome" value={nome} onChange={(e) => setNome(e.target.value)} autoCapitalize="words" />
      <Botao type="submit" disabled={!nome.trim()}>Salvar</Botao>
    </form>
  )
}

function FolhaPerfil({ aberta, fechar }: { aberta: boolean; fechar: () => void }) {
  return (
    <Folha aberta={aberta} fechar={fechar} titulo="Seu nome">
      {aberta ? <ConteudoPerfil fechar={fechar} /> : null}
    </Folha>
  )
}

function ConteudoPerfil({ fechar }: { fechar: () => void }) {
  const { eu, salvarPerfil } = useLoja()
  const [nome, setNome] = useState(eu?.nome ?? '')
  const [enviando, setEnviando] = useState(false)
  const valido = nome.trim().length > 0
  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (!valido) return
    setEnviando(true)
    const ok = await salvarPerfil(nome.trim())
    setEnviando(false)
    if (ok) fechar()
  }
  return (
    <form onSubmit={enviar} className="flex flex-col gap-6 pt-3">
      <Campo rotulo="Nome" value={nome} onChange={(e) => setNome(e.target.value)} autoCapitalize="words" maxLength={60} erro={valido ? undefined : 'Escreva o seu nome.'} />
      <Botao type="submit" disabled={!valido} carregando={enviando}>Salvar</Botao>
    </form>
  )
}

