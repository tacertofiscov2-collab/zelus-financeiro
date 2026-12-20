import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { useFecharNoVoltar } from './useFecharNoVoltar'
import { useEsconderAviso } from './Avisos'

type Props = {
  aberta: boolean
  fechar: () => void
  titulo?: string
  cheia?: boolean // ocupa a tela toda (editar lançamento)
  children: ReactNode
  rotulo?: string
}

// Folha que sobe de baixo. Fecha no X, tocando fora, no Esc e no botão voltar do celular.
export function Folha({ aberta, fechar, titulo, cheia = false, children, rotulo }: Props) {
  useFecharNoVoltar(aberta, fechar)
  const painel = useRef<HTMLDivElement>(null)
  const esconderAviso = useEsconderAviso()
  useEffect(() => { if (aberta) esconderAviso() }, [aberta, esconderAviso])

  useEffect(() => {
    if (!aberta) return
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') fechar() }
    window.addEventListener('keydown', tecla)
    const anterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    painel.current?.focus()
    return () => {
      window.removeEventListener('keydown', tecla)
      document.body.style.overflow = anterior
    }
  }, [aberta, fechar])

  return createPortal(
    <AnimatePresence>
      {aberta ? (
        <div className="fixed inset-x-0 top-[var(--topo-visivel)] z-40 h-[var(--altura-visivel)] flex justify-center">
          <motion.div
            className="absolute inset-0 bg-[#171513]/35"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={fechar}
          />
          <motion.div
            ref={painel}
            role="dialog"
            aria-modal="true"
            aria-label={rotulo ?? titulo}
            tabIndex={-1}
            className={`absolute bottom-0 flex w-full max-w-[440px] flex-col bg-fundo shadow-[var(--sombra-folha)] outline-none ${cheia ? 'top-0' : 'max-h-[92%] baixa:max-h-full rounded-t-[22px]'}`}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'tween', ease: [0.2, 0, 0, 1], duration: 0.28 }}
          >
            {titulo ? (
              <div className="flex shrink-0 items-center justify-between px-5 pt-5 pb-2 baixa:pt-3">
                <h2 className="font-titulo text-[22px] leading-tight">{titulo}</h2>
                <button onClick={fechar} aria-label="Fechar" className="-mr-2 flex size-11 items-center justify-center rounded-full text-texto-suave active:bg-destaque-suave">
                  <X size={22} strokeWidth={1.75} />
                </button>
              </div>
            ) : null}
            <div className={`sem-barra flex min-h-0 flex-auto flex-col overflow-y-auto overscroll-contain ${cheia ? '' : 'px-5 pb-[max(env(safe-area-inset-bottom),20px)] baixa:pb-[max(env(safe-area-inset-bottom),12px)]'}`}>{children}</div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  )
}
