import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CalendarDays } from 'lucide-react'
import { Layout, Pagina, Titulo } from '../componentes/Layout'
import { Grupo, LinhaLista as Linha, Lista } from '../componentes/Basicos'
import { Folha } from '../componentes/Folha'
import { Botao } from '../componentes/Botao'
import { Campo } from '../componentes/Campo'
import { EntradaValor } from '../componentes/EntradaValor'
import { SeletorData } from '../componentes/SeletorData'
import { useAviso } from '../componentes/Avisos'
import { useLoja } from '../estado/Loja'
import { dataCurta, hoje, somarDias } from '../dados/datas'
import { reais } from '../dados/formatar'
import { baixar, gerarPlanilha } from '../dados/planilha'
import { instalacao } from '../dados/instalacao'

type Folhas = 'empresa' | 'perfil' | 'saldo' | 'instalar' | 'sair' | null

export function Ajustes() {
  const loja = useLoja()
  const navegar = useNavigate()
  const aviso = useAviso()
  const [params, setParams] = useSearchParams()
  const [folha, setFolha] = useState<Folhas>(params.get('saldo') ? 'saldo' : null)
  const fechar = () => {
    setFolha(null)
    if (params.get('saldo')) setParams({}, { replace: true })
  }
  // Cada conta é de uma pessoa: aqui aparece só quem está logado (a outra pessoa aparece só na Empresa).
  const { empresa, socios, conta, lancamentos, clientes, eu, exemplo } = loja
  const saldo = empresa?.saldoInicial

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
      <Pagina>
        <Grupo titulo="Empresa">
          <Lista>
            <Linha rotulo="Nome" valor={empresa?.nome} abrir={() => setFolha('empresa')} />
          </Lista>
        </Grupo>

        <Grupo titulo="Minha conta">
          <Lista>
            <Linha rotulo="Seu nome" valor={eu?.nome} abrir={() => setFolha('perfil')} />
            <Linha rotulo="E-mail" valor={exemplo ? 'Conta de exemplo' : conta?.email ?? ''} />
            <Linha rotulo="Instalar na tela inicial" abrir={() => setFolha('instalar')} />
          </Lista>
        </Grupo>

        <Grupo titulo="Caixa">
          <Lista>
            <Linha
              rotulo="Saldo inicial"
              valor={saldo ? `${reais(saldo.valor)} em ${dataCurta(saldo.data)}` : 'Não informado'}
              abrir={() => setFolha('saldo')}
            />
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
          <Linha rotulo={exemplo ? 'Sair do exemplo' : 'Sair da conta'} forte abrir={() => setFolha('sair')} semSeta />
        </Lista>
      </Pagina>

      <FolhaEmpresa aberta={folha === 'empresa'} fechar={fechar} />
      <FolhaPerfil aberta={folha === 'perfil'} fechar={fechar} />
      <FolhaSaldo aberta={folha === 'saldo'} fechar={fechar} />
      <FolhaInstalar aberta={folha === 'instalar'} fechar={fechar} />
      <Folha aberta={folha === 'sair'} fechar={fechar} titulo={exemplo ? 'Sair do exemplo?' : 'Sair da conta?'}>
        <p className="pt-1 text-texto-suave">{exemplo ? 'Os dados de exemplo somem deste celular.' : 'Para voltar, entre com o seu e‑mail e a sua senha.'}</p>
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

export function FolhaSaldo({ aberta, fechar }: { aberta: boolean; fechar: () => void }) {
  return (
    <Folha aberta={aberta} fechar={fechar} titulo="Saldo inicial">
      {aberta ? <ConteudoSaldo fechar={fechar} /> : null}
    </Folha>
  )
}

function ConteudoSaldo({ fechar }: { fechar: () => void }) {
  const { empresa, salvarEmpresa } = useLoja()
  const atual = empresa?.saldoInicial
  const [valor, setValor] = useState(atual?.valor ?? 0)
  const [data, setData] = useState(atual?.data ?? hoje())
  const [escolhendo, setEscolhendo] = useState(false)
  const h = hoje()
  const salvar = async (saldoInicial: typeof atual | null) => {
    if (!empresa) return
    if (await salvarEmpresa({ nome: empresa.nome, saldoInicial: saldoInicial ?? null })) fechar()
  }
  // Acima de 600px de altura o teclado encolhe para caber sem rolar; abaixo disso a folha rola de verdade.
  return (
    <div className="flex flex-col [@media(min-height:601px)]:min-h-0 [@media(min-height:601px)]:flex-1">
      <p className="pt-1 text-[15px] text-texto-suave">Quanto a empresa tinha no começo do dia escolhido. O caixa conta a partir dele.</p>
      <button
        onClick={() => setEscolhendo(true)}
        className="mt-4 inline-flex min-h-10 items-center gap-1.5 self-start rounded-full border border-borda px-3.5 text-[15px] active:bg-destaque-suave"
      >
        <CalendarDays size={17} strokeWidth={1.75} />
        {data === h ? 'Hoje' : data === somarDias(h, -1) ? 'Ontem' : dataCurta(data)}
      </button>
      <EntradaValor inicial={atual?.valor} aoMudar={setValor} />
      <div className="flex flex-col gap-1 pt-3">
        <Botao onClick={() => salvar({ valor, data: data > h ? h : data })}>Salvar</Botao>
        {atual ? <Botao variante="texto" className="self-center" onClick={() => salvar(null)}>Remover saldo inicial</Botao> : null}
      </div>
      <SeletorData aberta={escolhendo} fechar={() => setEscolhendo(false)} valor={data} mudar={(d) => setData(d > h ? h : d)} />
    </div>
  )
}

function FolhaInstalar({ aberta, fechar }: { aberta: boolean; fechar: () => void }) {
  const info = instalacao()
  return (
    <Folha aberta={aberta} fechar={fechar} titulo="Instalar na tela inicial">
      {info.instalado ? (
        <p className="pt-1 text-texto-suave">O app já está instalado neste celular.</p>
      ) : info.pedido ? (
        <div className="flex flex-col gap-5 pt-1">
          <p className="text-texto-suave">Fica com ícone próprio e abre direto no teclado de lançar.</p>
          <Botao onClick={async () => { await info.pedido?.(); fechar() }}>Instalar</Botao>
        </div>
      ) : (
        <ol className="flex flex-col gap-4 pt-2">
          {(info.ios
            ? ['Toque em Compartilhar, na barra do Safari.', 'Role e toque em Adicionar à Tela de Início.', 'Toque em Adicionar.']
            : ['Abra o menu do navegador (os três pontos).', 'Toque em Instalar app ou Adicionar à tela inicial.', 'Confirme.']
          ).map((passo, i) => (
            <li key={i} className="flex gap-4">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-destaque-suave text-sm font-semibold">{i + 1}</span>
              <span className="pt-0.5">{passo}</span>
            </li>
          ))}
        </ol>
      )}
    </Folha>
  )
}
