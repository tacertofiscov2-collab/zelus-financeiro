import { Route, Routes } from 'react-router-dom'
import { Inicio } from './telas/Inicio'
import { NaoEncontrado } from './telas/NaoEncontrado'
import { Privacidade } from './telas/legais/Privacidade'
import { Termos } from './telas/legais/Termos'

export function Rotas() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="/privacidade" element={<Privacidade />} />
      <Route path="/termos" element={<Termos />} />
      <Route path="*" element={<NaoEncontrado />} />
    </Routes>
  )
}
