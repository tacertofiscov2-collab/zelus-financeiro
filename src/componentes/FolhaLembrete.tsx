import { useEffect, useState } from 'react'
import { instalacao } from '../dados/instalacao'
import { HORA_PADRAO, lerLembrete, salvarLembrete } from '../dados/lembrete'
import { Botao } from './Botao'
import { Interruptor } from './Basicos'
import { Folha } from './Folha'

type Props = { aberta: boolean; fechar: () => void; instalar: () => void; usuario: string; empresa: string }

export function FolhaLembrete(props: Props) {
  return (
    <Folha aberta={props.aberta} fechar={props.fechar} titulo="Lembrete">
      {props.aberta ? <Conteudo {...props} /> : null}
    </Folha>
  )
}

function Conteudo({ instalar, usuario, empresa }: Props) {
  const chaveHorario = 'zelus:lembrete-horario:' + usuario
  const [horario, setHorario] = useState(() => {
    try { return localStorage.getItem(chaveHorario) ?? HORA_PADRAO } catch { return HORA_PADRAO }
  })
  const [ligado, setLigado] = useState(false)
  const [ocupado, setOcupado] = useState(true)
  const [erro, setErro] = useState('')
  const { ios, instalado } = instalacao()
  useEffect(() => {
    let ativo = true
    lerLembrete(usuario).then((preferencia) => {
      if (!ativo || !preferencia) return
      setHorario(preferencia.horario)
      setLigado(preferencia.ligado)
    }).catch(() => { if (ativo) setErro('Não deu para carregar o lembrete.') })
      .finally(() => { if (ativo) setOcupado(false) })
    return () => { ativo = false }
  }, [usuario])

  const guardarHorario = (hora: string) => {
    setHorario(hora)
    try { localStorage.setItem(chaveHorario, hora) } catch { /* armazenamento indisponível */ }
  }

  const salvar = async (hora: string, ativo: boolean, pedir = false) => {
    setOcupado(true)
    setErro('')
    try {
      await salvarLembrete(usuario, empresa, hora, ativo, pedir)
      guardarHorario(hora)
      setLigado(ativo)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não deu para salvar o lembrete.')
    } finally {
      setOcupado(false)
    }
  }

  if (ios && !instalado) return (
    <Botao variante="secundario" className="mt-3 h-auto py-3" onClick={instalar}>
      No iPhone, coloque o app na tela inicial para receber lembretes
    </Botao>
  )
  return (
    <div className="flex flex-col gap-3 pt-2">
      <fieldset disabled={ocupado} className="flex min-w-0 flex-col gap-3">
        <Interruptor rotulo="Receber lembrete" ligado={ligado} mudar={(ativo) => void salvar(horario, ativo, true)} />
        <label className="flex items-center justify-between gap-3">
          <span>Horário de Brasília</span>
          <input aria-label="Horário do lembrete" className="min-w-0 rounded-md border border-borda px-3 py-2"
            type="time" value={horario} onChange={(e) => {
              const hora = e.target.value
              if (!hora) return
              if (ligado) void salvar(hora, true)
              else guardarHorario(hora)
            }} />
        </label>
      </fieldset>
      {erro ? <p role="alert" className="text-erro">{erro}</p> : null}
    </div>
  )
}
