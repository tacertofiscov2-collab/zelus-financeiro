import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'

// Aviso curto no topo ("Saída lançada · Desfazer"). Some sozinho em 4 segundos.

type Aviso = { id: number; texto: string; rota: string; acao?: { rotulo: string; fazer: () => void } }
type Mostrar = (texto: string, acao?: Aviso['acao']) => void

const Contexto = createContext<Mostrar>(() => {})
const ContextoEsconder = createContext<() => void>(() => {})

export function AvisosProvider({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const mostrar = useCallback<Mostrar>((texto, acao) => {
    window.clearTimeout(timer.current)
    setAviso({ id: Date.now(), texto, acao, rota: window.location.pathname })
    timer.current = window.setTimeout(() => setAviso(null), acao ? 5000 : 3000)
  }, [])
  const esconder = useCallback(() => setAviso(null), [])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  // Mudou de tela: o aviso da tela anterior some (não fica por cima do título da próxima).
  const { pathname } = useLocation()
  const visivel = aviso && aviso.rota === pathname ? aviso : null

  return (
    <Contexto.Provider value={mostrar}>
      <ContextoEsconder.Provider value={esconder}>
      {children}
      {createPortal(
        <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-[max(env(safe-area-inset-top),6px)]">
          <AnimatePresence>
            {visivel ? (
              <motion.div
                key={visivel.id}
                role="status"
                className="pointer-events-auto flex w-full max-w-[408px] items-center justify-between gap-3 min-h-11 rounded-md bg-destaque py-0.5 pr-1.5 pl-4 text-[15px] text-destaque-texto shadow-[0_8px_24px_rgba(23,21,19,0.18)]"
                initial={{ y: -16, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -16, opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
              >
                <span className="py-2 leading-snug">{visivel.texto}</span>
                {visivel.acao ? (
                  <button
                    className="min-h-10 shrink-0 rounded-sm px-3 font-semibold text-bege active:bg-white/10"
                    onClick={() => { visivel.acao?.fazer(); setAviso(null) }}
                  >
                    {visivel.acao.rotulo}
                  </button>
                ) : null}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>,
        document.body,
      )}
      </ContextoEsconder.Provider>
    </Contexto.Provider>
  )
}

export function useAviso(): Mostrar {
  return useContext(Contexto)
}

export function useEsconderAviso(): () => void {
  return useContext(ContextoEsconder)
}
