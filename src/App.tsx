import { useEffect } from 'react'
import { SECAO_DE, useApp } from './app/store'
import { SECOES } from './dados/secoes'
import { hojeISO } from './dominio/estado'
import { statusDa } from './dominio/progresso'
import type { Status } from './dominio/tipos'
import { Cena } from './cena/Cena'
import { Avisos } from './ui/Avisos'
import { Senha } from './ui/Senha'
import { CartaoHover, FichaChapa } from './ui/CartaoChapa'
import { Etiquetas } from './ui/Etiquetas'
import { baixarCsv } from './ui/exportar'
import { BotaoMenu, Menu } from './ui/Menu'
import { DiaRegistro } from './ui/DiaRegistro'
import { Processo } from './ui/Processo'
import { Registro } from './ui/Registro'
import { Report } from './ui/report/Report'
import { Timeline } from './ui/Timeline'
import { ToggleVagao } from './ui/ToggleVagao'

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
      } else if (st.selecionada && TECLAS[e.key] && statusDa(SECAO_DE[st.selecionada].acao).includes(TECLAS[e.key])) {
        st.definirStatus(st.selecionada, TECLAS[e.key])
      }
    }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [])
}

/** Abre a impressão (uma folha A4, ver report.css) com um nome de arquivo útil para o PDF. */
function exportarPdf() {
  const titulo = document.title
  document.title = `Contingência ${useApp.getState().vagaoId} ${hojeISO()}`
  addEventListener('afterprint', () => { document.title = titulo }, { once: true })
  window.print()
}

const DICAS = {
  geral: 'Clique num vagão para aproximar · arraste para girar',
  carro: 'Clique numa seção para abrir · Esc volta',
  secao: 'Clique numa chapa para selecionar · 1 2 3 (4 no fundo) definem o status · Esc volta',
}

function Modelo() {
  const nav = useApp(s => s.nav)
  const enviar = useApp(s => s.enviar)
  const secao = SECOES.find(s => s.id === nav.secaoId)
  return (
    <main id="cena">
      <Cena />
      <Etiquetas />
      <div className="topo">
        <ToggleVagao comAmbos />
        <DiaRegistro />
        {nav.nivel !== 'geral' && <button className="btn" onClick={() => enviar({ tipo: 'voltar' })}>Voltar</button>}
        {secao && <b className="secao-aberta">{secao.nome}</b>}
        <Processo />
      </div>
      <CartaoHover />
      <FichaChapa />
      <div className="dica">{DICAS[nav.nivel]}</div>
    </main>
  )
}

export default function App() {
  useTeclado()
  const pagina = useApp(s => s.pagina)
  return (
    <div className="app">
      <Menu>
        {pagina === 'report' && <>
          <BotaoMenu icone="pdf" nome="Exportar PDF" onClick={exportarPdf} />
          <BotaoMenu icone="csv" nome="Exportar CSV" onClick={() => baixarCsv(useApp.getState().vagaoId)} />
        </>}
      </Menu>
      {pagina === 'report' ? <Report /> : pagina === 'timeline' ? <Timeline /> : pagina === 'registro' ? <Registro /> : <Modelo />}
      <Avisos />
      <Senha />
    </div>
  )
}
