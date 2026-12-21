import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLoja } from '../estado/Loja'
import { useAviso } from '../componentes/Avisos'

// Abre a empresa de exemplo (dados fictícios, só neste celular) e vai direto para o teclado. Link: /exemplo
export function Exemplo() {
  const { entrarComExemplo, exemplo, conta, carregado } = useLoja()
  const navegar = useNavigate()
  const aviso = useAviso()
  const iniciou = useRef(false)
  const pronto = useRef(false)

  useEffect(() => {
    if (iniciou.current) return
    iniciou.current = true
    void entrarComExemplo().then(() => { pronto.current = true })
  }, [entrarComExemplo])

  useEffect(() => {
    if (!exemplo || !conta || !carregado) return
    const espera = window.setInterval(() => {
      if (!pronto.current) return
      window.clearInterval(espera)
      navegar('/', { replace: true })
      aviso('Dados de exemplo carregados')
    }, 30)
    return () => window.clearInterval(espera)
  }, [exemplo, conta, carregado, navegar, aviso])

  return <div className="h-dvh bg-fundo" aria-busy="true" />
}
