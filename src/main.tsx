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

// Remove apenas a empresa fictícia e suas cópias de versões anteriores.
try {
  for (const chave of ['contas', 'empresas', 'sessao', 'versao']) localStorage.removeItem('zelus:exemplo:' + chave)
  for (const nome of ['paulo', 'lucas']) localStorage.removeItem(`zelus:copia:exemplo-${nome}-conta`)
  if (localStorage.getItem('zelus:modo') === 'exemplo') localStorage.removeItem('zelus:modo')
} catch { /* armazenamento indisponível */ }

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
