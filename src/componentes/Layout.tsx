import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

type Props = { children: ReactNode }

// Moldura padrão: coluna estreita, mobile primeiro, rodapé com páginas legais.
export function Layout({ children }: Props) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-5 pt-[max(env(safe-area-inset-top),1.5rem)] pb-[max(env(safe-area-inset-bottom),1.5rem)]">
      <main className="flex-1">{children}</main>
      <footer className="mt-12 flex gap-4 text-sm text-texto-fraco">
        <Link to="/privacidade" className="hover:text-texto-suave">Privacidade</Link>
        <Link to="/termos" className="hover:text-texto-suave">Termos</Link>
      </footer>
    </div>
  )
}
