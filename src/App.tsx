import { useEffect } from 'react'
import { SECAO_DE, useApp, useVagao } from './app/store'
import { SECOES } from './dados/secoes'
import type { Status } from './dominio/tipos'
import { Cena } from './cena/Cena'
import { Avisos } from './ui/Avisos'
import { CartaoHover, FichaChapa } from './ui/CartaoChapa'
import { Etiquetas } from './ui/Etiquetas'
import { Graficos } from './ui/Graficos'
import { Report } from './ui/Report'
import { PainelLateral } from './ui/PainelLateral'
import { Processo } from './ui/Processo'

if (import.meta.env.DEV) (window as unknown as { useApp: typeof useApp }).useApp = useApp

const TECLAS: Record<string, Status> = { '1': 'pendente', '2': 'em-andamento', '3': 'concluida', '4': 'substituida' }

function useTeclado() {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement
      if (alvo.closest('input, textarea, select')) return
      const st = useApp.getState()
      if (st.pagina !== 'modelo') return
      if (e.key === 'Escape') {
        if (st.selecionada) st.selecionar(null)
        else st.enviar({ tipo: 'voltar' })
      } else if (st.selecionada && TECLAS[e.key]) {
        // só as chapas de fundo podem ser substituídas
        if (TECLAS[e.key] === 'substituida' && SECAO_DE[st.selecionada].acao !== 'reparo') return
        st.definirStatus(st.selecionada, TECLAS[e.key])
      }
    }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [])
}

const DICAS = {
  geral: 'Clique no carro para aproximar · arraste para girar',
  carro: 'Clique numa seção para abrir · Esc volta',
  secao: 'Passe o mouse nas chapas · clique para selecionar · 1 2 3 (4 no fundo) definem o status · Esc volta',
}

function Topo() {
  const nav = useApp(s => s.nav)
  const vagao = useVagao()
  const enviar = useApp(s => s.enviar)
  const secao = nav.secaoId ? SECOES.find(s => s.id === nav.secaoId) : null
  return (
    <div className="topo">
      <h1 className="titulo"><img className="marca" src={import.meta.env.BASE_URL + "favicon.svg"} alt="" width={36} height={36} />Reparo do Vagão</h1>
      {nav.nivel !== 'geral' && <button className="btn" onClick={() => enviar({ tipo: 'voltar' })}>← Voltar</button>}
      <div className="mig">Carro de apagamento · <b>{vagao.nome}</b>{secao && <> › <b>{secao.nome}</b></>}</div>
      <Processo />
    </div>
  )
}

export default function App() {
  useTeclado()
  const nivel = useApp(s => s.nav.nivel)
  const pagina = useApp(s => s.pagina)
  return (
    <div className={`app pg-${pagina}`}>
      {pagina === 'report' ? <Report /> : pagina === 'graficos' ? <Graficos /> : <main id="cena">
        <Cena />
        <Etiquetas />
        <Topo />
        <CartaoHover />
        <FichaChapa />
        <Avisos />
        <div className="dica">{DICAS[nivel]}</div>
      </main>}
      <PainelLateral />
    </div>
  )
}
