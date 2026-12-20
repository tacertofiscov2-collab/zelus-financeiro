import { useEffect, useRef } from 'react'

// Quando uma folha abre, o botão voltar do celular fecha a folha em vez de sair da tela.
// Funciona com folha dentro de folha: cada uma fecha só quando sai a entrada dela.
export function useFecharNoVoltar(aberto: boolean, fechar: () => void) {
  const fecharRef = useRef(fechar)
  useEffect(() => { fecharRef.current = fechar })

  useEffect(() => {
    if (!aberto) return
    const marca = `folha-${Math.random().toString(36).slice(2)}`
    let empurrou = false
    let fechouPeloVoltar = false
    const t = window.setTimeout(() => {
      window.history.pushState({ ...window.history.state, folha: marca }, '')
      empurrou = true
    }, 0)
    const voltar = () => {
      if (!empurrou || window.history.state?.folha === marca) return
      fechouPeloVoltar = true
      fecharRef.current()
    }
    window.addEventListener('popstate', voltar)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('popstate', voltar)
      // Espera um instante: se a folha fechou porque o app mudou de tela, a entrada já foi trocada e não volta.
      if (empurrou && !fechouPeloVoltar) {
        window.setTimeout(() => { if (window.history.state?.folha === marca) window.history.back() }, 120)
      }
    }
  }, [aberto])
}
