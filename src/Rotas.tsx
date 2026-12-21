import type { ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useLoja } from './estado/Loja'
import { Entrar } from './telas/Entrar'
import { CriarConta } from './telas/CriarConta'
import { NovaSenha } from './telas/NovaSenha'
import { Convite } from './telas/Convite'
import { Lancar } from './telas/Lancar'
import { Historico } from './telas/Historico'
import { Empresa } from './telas/Empresa'
import { LancamentosEmpresa } from './telas/LancamentosEmpresa'
import { Caixa, ContasFixasTela, Funcionarios, MetaTela, Proximos, ResumoMes } from './telas/EmpresaDetalhes'
import { ClienteDetalhe, Clientes } from './telas/Clientes'
import { Ajustes } from './telas/Ajustes'
import { Importar } from './telas/Importar'
import { NaoEncontrado } from './telas/NaoEncontrado'
import { Privacidade } from './telas/legais/Privacidade'
import { Botao } from './componentes/Botao'
import { TEXTO_EMPRESA_CHEIA } from './dados/mensagens'
import { InstalacaoInicial } from './componentes/FolhaInstalar'

const Branco = () => <div className="h-dvh bg-fundo" aria-busy="true" />

// Sem login → entrar. Logado sem empresa → começar. Senão, o app.
// O key faz o redirecionamento rodar de novo se o endereço mudar por baixo (ex.: voltar do celular).
function Protegida({ children }: { children: ReactNode }) {
  const { conta, carregado, erroCarga, empresa, recarregar, sair } = useLoja()
  const { key, pathname } = useLocation()
  if (!conta) return <Navigate key={key} to="/entrar" state={{ destino: pathname === '/empresa/proximos' ? pathname : '/' }} replace />
  if (!carregado) return erroCarga ? <SemConexao cheia={erroCarga === 'empresa_completa'} tentar={recarregar} sair={sair} /> : <Branco />
  if (!empresa) return <SemConexao tentar={recarregar} sair={sair} />
  return children
}

function SoDeslogado({ children }: { children: ReactNode }) {
  const { conta, carregado, erroCarga, recarregar, sair } = useLoja()
  const { key, state } = useLocation()
  if (!conta) return children
  if (!carregado) return erroCarga ? <SemConexao cheia={erroCarga === 'empresa_completa'} tentar={recarregar} sair={sair} /> : <Branco />
  return <Navigate key={key} to={state?.destino === '/empresa/proximos' ? state.destino : '/'} replace />
}

function SemConexao({ tentar, sair, cheia = false }: { cheia?: boolean; tentar: () => Promise<void>; sair: () => Promise<void> }) {
  return (
    <div className="mx-auto flex h-dvh max-w-[440px] flex-col justify-center gap-6 bg-fundo px-6">
      <div>
        <h1 className="font-titulo text-[28px] leading-tight">{cheia ? TEXTO_EMPRESA_CHEIA : 'Sem conexão'}</h1>
        {!cheia ? <p className="mt-2 text-texto-suave">Não deu para buscar os lançamentos da empresa. Confira a internet e tente de novo.</p> : null}
      </div>
      <div className="flex flex-col gap-3">
        {!cheia ? <Botao onClick={() => void tentar()}>Tentar de novo</Botao> : null}
        <Botao variante="texto" className="self-center" onClick={() => void sair()}>Sair da conta</Botao>
      </div>
    </div>
  )
}

export function Rotas() {
  const { pronto, conta, empresa } = useLoja()
  const local = useLocation()
  if (!pronto) return <Branco />

  return (
    <>
      <Routes location={local}>
        <Route path="/entrar" element={<SoDeslogado><Entrar /></SoDeslogado>} />
        <Route path="/criar-conta" element={<SoDeslogado><CriarConta /></SoDeslogado>} />
        <Route path="/nova-senha" element={<NovaSenha />} />
        <Route path="/convite/:codigo" element={<Convite />} />
        <Route path="/" element={<Protegida><Lancar /></Protegida>} />
        <Route path="/historico" element={<Protegida><Historico /></Protegida>} />
        <Route path="/empresa" element={<Protegida><Empresa /></Protegida>} />
        <Route path="/empresa/lancamentos" element={<Protegida><LancamentosEmpresa /></Protegida>} />
        <Route path="/empresa/caixa" element={<Protegida><Caixa /></Protegida>} />
        <Route path="/empresa/meta" element={<Protegida><MetaTela /></Protegida>} />
        <Route path="/empresa/mes" element={<Protegida><ResumoMes /></Protegida>} />
        <Route path="/empresa/proximos" element={<Protegida><Proximos /></Protegida>} />
        <Route path="/empresa/clientes" element={<Protegida><Clientes /></Protegida>} />
        <Route path="/empresa/clientes/:id" element={<Protegida><ClienteDetalhe /></Protegida>} />
        <Route path="/empresa/funcionarios" element={<Protegida><Funcionarios /></Protegida>} />
        <Route path="/empresa/contas-fixas" element={<Protegida><ContasFixasTela /></Protegida>} />
        <Route path="/ajustes" element={<Protegida><Ajustes /></Protegida>} />
        <Route path="/importar" element={<Protegida><Importar /></Protegida>} />
        <Route path="/comecar" element={<Navigate to="/" replace />} />
        <Route path="/exemplo" element={<Navigate to="/" replace />} />
        <Route path="/privacidade" element={<Privacidade />} />
        <Route path="/lancamentos" element={<Navigate to="/historico" replace />} />
        <Route path="/meus" element={<Navigate to="/historico" replace />} />
        <Route path="/resumo" element={<Navigate to="/empresa" replace />} />
        <Route path="*" element={<NaoEncontrado />} />
      </Routes>
      {conta && empresa ? <InstalacaoInicial key={conta.id} /> : null}
    </>
  )
}
