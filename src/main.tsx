import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Analytics } from '@vercel/analytics/react'
import '@fontsource-variable/inter/wght.css'
import '@fontsource/bodoni-moda/latin-400.css'
import { Rotas } from './Rotas'
import { LojaProvider } from './estado/Loja'
import { AvisosProvider } from './componentes/Avisos'
import { ouvirInstalacao } from './dados/instalacao'
import './estilo/global.css'

// No Safari, a barra e o teclado do sistema podem mudar a área visível sem redimensionar a janela.
const visor = window.visualViewport
function ajustarVisor() {
  const altura = visor?.height || window.innerHeight
  const raiz = document.documentElement
  raiz.style.setProperty('--altura-visivel', `${altura}px`)
  raiz.style.setProperty('--topo-visivel', `${visor?.offsetTop ?? 0}px`)
  raiz.toggleAttribute('data-baixa', altura <= 600)
}
ajustarVisor()
window.addEventListener('resize', ajustarVisor)
visor?.addEventListener('resize', ajustarVisor)
visor?.addEventListener('scroll', ajustarVisor)

ouvirInstalacao()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AvisosProvider>
        <LojaProvider>
          <Rotas />
        </LojaProvider>
      </AvisosProvider>
    </BrowserRouter>
    {!['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname) && <Analytics />}
  </StrictMode>,
)
