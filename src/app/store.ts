import { create } from 'zustand'
import { SECOES, migrarId } from '../dados/secoes'
import { VAGAO_POR_ID, VAGOES, comSecao, vagaoAberto, type Vagao, type VagaoAberto } from '../dados/vagoes'
import { listarChapas } from '../dominio/chapas'
import * as est from '../dominio/estado'
import { navegar, type EventoNav, type Nav } from '../dominio/navegacao'
import { carregar, exportar as exportarEstado, importar as importarEstado, salvar } from '../dominio/persistencia'
import type { Chapa, EstadoSalvo, Secao, Status } from '../dominio/tipos'

/** Todas as chapas do modelo (o Vagão 01 tem todas; os outros vagões, uma parte). */
export const CHAPAS: Chapa[] = listarChapas(SECOES)
const SECAO_POR_ID: Record<string, Secao> = Object.fromEntries(SECOES.map(s => [s.id, s]))
/** seção de cada chapa, por id da chapa */
export const SECAO_DE: Record<string, Secao> = Object.fromEntries(CHAPAS.map(c => [c.id, SECAO_POR_ID[c.secaoId]]))
export const CHAPA_POR_ID: Record<string, Chapa> = Object.fromEntries(CHAPAS.map(c => [c.id, c]))

/** 'concluida' filtra todas as terminadas (reparadas/trocadas e substituídas). */
export type Filtro = Status | 'todas'
export type Pagina = 'modelo' | 'graficos'

export interface App {
  vagaoId: string
  pagina: Pagina
  estado: EstadoSalvo
  nav: Nav
  selecionada: string | null
  hover: string | null
  filtro: Filtro
  aviso: string | null
  /** estado salvo dos outros vagões (os que aparecem ao lado na cena, só para ver) */
  outros: Record<string, EstadoSalvo>
  /** vagão de fora sob o mouse, na cena */
  hoverVagao: string | null
  enviar(ev: EventoNav): void
  selecionar(id: string | null): void
  setHover(id: string | null): void
  definirStatus(id: string, s: Status): void
  definirData(id: string, d: string | null): void
  definirObs(id: string, o: string): void
  adicionarDesvio(secaoId: string, data: string, texto: string): void
  removerDesvio(secaoId: string, id: string): void
  exportar(): { nome: string; texto: string }
  importar(texto: string): boolean
  setFiltro(f: Filtro): void
  fecharAviso(): void
  trocarVagao(id: string): void
  /** troca para o vagão e já aproxima a câmera dele (clique no vagão ao lado) */
  abrirVagao(id: string): void
  setHoverVagao(id: string | null): void
  /** liga/desliga uma seção no vagão aberto (as marcações dela ficam guardadas) */
  ligarSecao(secaoId: string, ligada: boolean): void
  irPagina(p: Pagina): void
}

function storage(): Storage | null {
  try { return window.localStorage } catch { return null }
}

function carregarVagao(v: Vagao): { estado: EstadoSalvo; aviso?: string } {
  const s = storage()
  return s ? carregar(s, v.ids, migrarId, v)
    : { estado: est.estadoVazio(v.carro), aviso: 'Este navegador não permite salvar dados; exporte um backup.' }
}

/* Endereço: #/vagao-01 (modelo 3D) ou #/vagao-01/graficos. Cada vagão tem seu link. */
function lerHash(): { vagaoId: string; pagina: Pagina } {
  const [, v, p] = (typeof location !== 'undefined' ? location.hash : '').split('/')
  return { vagaoId: VAGAO_POR_ID[v] ? v : VAGOES[0].id, pagina: p === 'graficos' ? 'graficos' : 'modelo' }
}
function escreverHash(vagaoId: string, pagina: Pagina) {
  if (typeof history === 'undefined') return
  const h = `#/${vagaoId}${pagina === 'graficos' ? '/graficos' : ''}`
  if (location.hash !== h) history.replaceState(null, '', h)
}

const rota = lerHash()
const inicial = carregarVagao(VAGAO_POR_ID[rota.vagaoId])
const carregarOutros = (ativo: string) =>
  Object.fromEntries(VAGOES.filter(v => v.id !== ativo).map(v => [v.id, carregarVagao(v).estado]))

export const useApp = create<App>((set, get) => ({
  vagaoId: rota.vagaoId,
  pagina: rota.pagina,
  estado: inicial.estado,
  nav: { nivel: 'geral', secaoId: null },
  selecionada: null,
  hover: null,
  filtro: 'todas',
  aviso: inicial.aviso ?? null,
  outros: carregarOutros(rota.vagaoId),
  hoverVagao: null,
  enviar: ev => {
    const nav = navegar(get().nav, ev)
    if (nav === get().nav) return
    set({ nav, selecionada: null, hover: null })
  },
  selecionar: id => set({ selecionada: id }),
  setHover: id => { if (get().hover !== id) set({ hover: id }) },
  definirStatus: (id, s) => set({ estado: est.definirStatus(get().estado, id, s, est.hojeISO()) }),
  definirData: (id, d) => set({ estado: est.definirData(get().estado, id, d) }),
  definirObs: (id, o) => set({ estado: est.definirObs(get().estado, id, o) }),
  adicionarDesvio: (secaoId, data, texto) =>
    set({ estado: est.adicionarDesvio(get().estado, secaoId, { id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, data, texto }) }),
  removerDesvio: (secaoId, id) => set({ estado: est.removerDesvio(get().estado, secaoId, id) }),
  exportar: () => {
    const hoje = est.hojeISO()
    const { texto, estado } = exportarEstado(get().estado, hoje)
    set({ estado })
    return { nome: `reparo-vagao-${estado.carro}-${hoje}.json`, texto }
  },
  importar: texto => {
    const v = vagaoAtual()
    const r = importarEstado(texto, v.ids, migrarId, v.carro)
    if (!r.ok) { set({ aviso: r.erro }); return false }
    set({ estado: r.estado, aviso: r.aviso ?? `Backup importado no ${v.nome}.`, selecionada: null })
    return true
  },
  setFiltro: f => set({ filtro: f }),
  fecharAviso: () => set({ aviso: null }),
  trocarVagao: id => {
    if (id === get().vagaoId || !VAGAO_POR_ID[id]) return
    const r = carregarVagao(VAGAO_POR_ID[id])
    // o vagão que sai continua na cena, ao lado, com o estado que estava na memória
    const { [id]: _, ...outros } = { ...get().outros, [get().vagaoId]: get().estado }
    set({ vagaoId: id, estado: r.estado, outros, aviso: r.aviso ?? null, nav: { nivel: 'geral', secaoId: null },
      selecionada: null, hover: null, hoverVagao: null, filtro: 'todas' })
  },
  abrirVagao: id => {
    get().trocarVagao(id)
    get().enviar({ tipo: 'clicarCarro' })
  },
  setHoverVagao: id => { if (get().hoverVagao !== id) set({ hoverVagao: id }) },
  ligarSecao: (secaoId, ligada) => {
    const { estado, nav, selecionada } = get()
    const novo = comSecao(VAGAO_POR_ID[get().vagaoId], estado, secaoId, ligada)
    if (novo === estado) return
    if (ligada) { set({ estado: novo }); return }
    // a seção some do vagão: sai dela se estava aberta e solta a chapa selecionada dela
    set({
      estado: novo, hover: null,
      nav: nav.secaoId === secaoId ? { nivel: 'carro', secaoId: null } : nav,
      selecionada: selecionada && SECAO_DE[selecionada].id === secaoId ? null : selecionada,
    })
  },
  irPagina: p => { if (p !== get().pagina) set({ pagina: p, selecionada: null, hover: null }) },
}))

export const vagaoAtual = (): VagaoAberto => {
  const s = useApp.getState()
  return vagaoAberto(VAGAO_POR_ID[s.vagaoId], s.estado)
}
/** Vagão aberto, com as seções ligadas nele (as que entram no acompanhamento). */
export const useVagao = (): VagaoAberto => {
  const v = VAGAO_POR_ID[useApp(s => s.vagaoId)]
  const secoes = useApp(s => s.estado.secoes)
  return vagaoAberto(v, { secoes })
}

useApp.subscribe((s, antes) => {
  if (s.vagaoId !== antes.vagaoId || s.pagina !== antes.pagina) escreverHash(s.vagaoId, s.pagina)
  // trocar de vagão carrega outro estado: nada a salvar
  if (s.estado === antes.estado || s.vagaoId !== antes.vagaoId) return
  const st = storage()
  try {
    if (st) salvar(st, s.estado, VAGAO_POR_ID[s.vagaoId].chave)
  } catch {
    useApp.setState({ aviso: 'Não foi possível salvar no navegador. Exporte um backup agora.' })
  }
})

if (typeof window !== 'undefined') {
  escreverHash(rota.vagaoId, rota.pagina)
  // Outra aba salvou este vagão: recarrega daqui em vez de sobrescrever as marcações dela no próximo save.
  window.addEventListener('storage', e => {
    const v = vagaoAtual()
    const outro = VAGOES.find(o => o.id !== v.id && o.chave === e.key)
    if (outro) useApp.setState(s => ({ outros: { ...s.outros, [outro.id]: carregarVagao(outro).estado } }))
    if (e.key !== v.chave) return
    const r = carregarVagao(v)
    useApp.setState({ estado: r.estado, aviso: r.aviso ?? 'Os dados foram atualizados em outra aba; esta tela foi recarregada.' })
  })
  // Link colado ou voltar/avançar do navegador
  window.addEventListener('hashchange', () => {
    const h = lerHash()
    useApp.getState().trocarVagao(h.vagaoId)
    useApp.getState().irPagina(h.pagina)
  })
}
