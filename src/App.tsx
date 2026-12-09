import { useEffect } from 'react'
import { useApp } from './app/store'
import { SECOES } from './dados/secoes'
import type { Status } from './dominio/tipos'
import { Cena } from './cena/Cena'
import { Avisos } from './ui/Avisos'
import { CartaoHover, FichaChapa } from './ui/CartaoChapa'
import { Etiquetas } from './ui/Etiquetas'
import { PainelLateral } from './ui/PainelLateral'
import { Processo } from './ui/Processo'

if (import.meta.env.DEV) (window as unknown as { useApp: typeof useApp }).useApp = useApp

const TECLAS: Record<string, Status> = { '1': 'pendente', '2': 'em-andamento', '3': 'concluida' }

function useTeclado() {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement
      if (alvo.closest('input, textarea, select')) return
      const st = useApp.getState()
      if (e.key === 'Escape') {
        if (st.selecionada) st.selecionar(null)
        else st.enviar({ tipo: 'voltar' })
      } else if (st.selecionada && TECLAS[e.key]) st.definirStatus(st.selecionada, TECLAS[e.key])
    }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [])
}

const DICAS = {
  geral: 'Clique no carro para aproximar · arraste para girar',
  carro: 'Clique numa seção para abrir · Esc volta',
  secao: 'Passe o mouse nas chapas · clique para selecionar · 1 2 3 definem o status · Esc volta',
}

function Topo() {
  const nav = useApp(s => s.nav)
  const enviar = useApp(s => s.enviar)
  const secao = nav.secaoId ? SECOES.find(s => s.id === nav.secaoId) : null
  return (
    <div className="topo">
      <h1 className="titulo"><img className="marca" src="/favicon.svg" alt="" width={36} height={36} />Reparo do Vagão</h1>
      {nav.nivel !== 'geral' && <button className="btn" onClick={() => enviar({ tipo: 'voltar' })}>← Voltar</button>}
      <div className="mig"><b>Carro de apagamento</b>{secao && <> › <b>{secao.nome}</b></>}</div>
      <Processo />
    </div>
  )
}

export default function App() {
  useTeclado()
  const nivel = useApp(s => s.nav.nivel)
  return (
    <div className="app">
      <main id="cena">
        <Cena />
        <Etiquetas />
        <Topo />
        <CartaoHover />
        <FichaChapa />
        <Avisos />
        <div className="dica">{DICAS[nivel]}</div>
      </main>
      <PainelLateral />
    </div>
  )
}
