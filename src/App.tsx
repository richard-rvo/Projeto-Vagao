import { useEffect, useState } from 'react'
import { SECAO_DE, useApp } from './app/store'
import { SECOES } from './dados/secoes'
import { hojeISO } from './dominio/estado'
import { statusDa } from './dominio/progresso'
import type { Status } from './dominio/tipos'
import { Cena } from './cena/Cena'
import { fotografar3D, type Foto3D } from './cena/captura'
import { Avisos } from './ui/Avisos'
import { Senha } from './ui/Senha'
import { CartaoHover, FichaChapa } from './ui/CartaoChapa'
import { ExportarPdf } from './ui/ExportarPdf'
import { Relatorio } from './ui/Relatorio'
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

/** Imprime com um nome de arquivo útil para o PDF; `depois` roda quando a impressão fecha. */
function imprimir(nome: string, depois?: () => void) {
  const titulo = document.title
  document.title = nome
  addEventListener('afterprint', () => { document.title = titulo; depois?.() }, { once: true })
  window.print()
}

/** Nome do arquivo: o dia do report, ex. "Dia 18 - OPR - Reparo do Vagão". */
const nomePdf = () => `Dia ${hojeISO().slice(8, 10)} - OPR - Reparo do Vagão`

/** A página aberta, numa folha A4 (ver report.css). */
const exportarPagina = () => imprimir(nomePdf())

/** Abre o 3D com os dois vagões, fotografa e volta para onde o usuário estava. */
async function fotoDosVagoes(): Promise<Foto3D | null> {
  const st = useApp.getState()
  const antes = { pagina: st.pagina, vagaoId: st.vagaoId, nav: st.nav }
  st.irPagina('modelo')
  st.verVagao('ambos')
  const foto = await fotografar3D()
  useApp.setState({ vagaoId: antes.vagaoId, nav: antes.nav })
  useApp.getState().irPagina(antes.pagina)
  return foto
}

const depoisDeDesenhar = async () => {
  await new Promise(r => setTimeout(r, 400))
  await Promise.all([...document.images].map(i => i.decode().catch(() => undefined)))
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
  const [escolhendo, setEscolhendo] = useState(false)
  // o PDF completo: a foto do 3D (ou null) enquanto o relatório está montado para imprimir
  const [relatorio, setRelatorio] = useState<{ foto: Foto3D | null } | null>(null)

  const exportarTudo = async (simular = false) => {
    useApp.setState({ aviso: 'Preparando o PDF…' })
    const foto = await fotoDosVagoes()
    useApp.setState({ aviso: foto ? null : 'Não deu para fotografar o 3D: o PDF sai sem a primeira folha.' })
    setRelatorio({ foto })
    await depoisDeDesenhar()
    if (!simular) imprimir(nomePdf(), () => setRelatorio(null))
  }
  const escolher = async (tudo: boolean) => {
    setEscolhendo(false)
    if (tudo) { void exportarTudo(); return }
    if (pagina === 'report') { exportarPagina(); return }
    // fora do report: abre o report do vagão aberto, imprime e volta
    useApp.getState().irPagina('report')
    await depoisDeDesenhar()
    imprimir(nomePdf(), () => useApp.getState().irPagina(pagina))
  }
  // só no desenvolvimento: ?pdf=tudo monta o relatório sem imprimir, para conferir a folha
  useEffect(() => {
    if (import.meta.env.DEV && location.search.includes('pdf=tudo')) void exportarTudo(true)
  }, [])

  return (
    <div className={'app' + (relatorio ? ' imprimindo-tudo' : '')}>
      <Menu>
        <BotaoMenu icone="pdf" nome="Exportar PDF" onClick={() => setEscolhendo(true)} />
        {pagina === 'report' && <BotaoMenu icone="csv" nome="Exportar CSV" onClick={() => baixarCsv(useApp.getState().vagaoId)} />}
      </Menu>
      {pagina === 'report' ? <Report /> : pagina === 'timeline' ? <Timeline /> : pagina === 'registro' ? <Registro /> : <Modelo />}
      <Avisos />
      <Senha />
      {escolhendo && <ExportarPdf noReport={pagina === 'report'} onEscolher={escolher} onFechar={() => setEscolhendo(false)} />}
      {relatorio && <Relatorio foto={relatorio.foto} />}
    </div>
  )
}
