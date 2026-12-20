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
    <Analytics />
  </StrictMode>,
)
