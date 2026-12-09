import { create } from 'zustand'
import { SECOES, migrarId } from '../dados/secoes'
import { listarChapas } from '../dominio/chapas'
import * as est from '../dominio/estado'
import { navegar, type EventoNav, type Nav } from '../dominio/navegacao'
import { CHAVE, carregar, exportar as exportarEstado, importar as importarEstado, salvar } from '../dominio/persistencia'
import type { Chapa, EstadoSalvo, Secao, Status } from '../dominio/tipos'

export const CHAPAS: Chapa[] = listarChapas(SECOES)
export const IDS = new Set(CHAPAS.map(c => c.id))
const SECAO_POR_ID: Record<string, Secao> = Object.fromEntries(SECOES.map(s => [s.id, s]))
/** seção de cada chapa, por id da chapa */
export const SECAO_DE: Record<string, Secao> = Object.fromEntries(CHAPAS.map(c => [c.id, SECAO_POR_ID[c.secaoId]]))
export const CHAPA_POR_ID: Record<string, Chapa> = Object.fromEntries(CHAPAS.map(c => [c.id, c]))

export type Filtro = Status | 'todas'

export interface App {
  estado: EstadoSalvo
  nav: Nav
  selecionada: string | null
  hover: string | null
  filtro: Filtro
  aviso: string | null
  enviar(ev: EventoNav): void
  selecionar(id: string | null): void
  setHover(id: string | null): void
  definirStatus(id: string, s: Status): void
  definirData(id: string, d: string | null): void
  definirObs(id: string, o: string): void
  exportar(): { nome: string; texto: string }
  importar(texto: string): boolean
  setFiltro(f: Filtro): void
  fecharAviso(): void
}

function storage(): Storage | null {
  try { return window.localStorage } catch { return null }
}

const inicial = (() => {
  const s = storage()
  return s ? carregar(s, IDS, migrarId) : { estado: est.estadoVazio(), aviso: 'Este navegador não permite salvar dados; exporte um backup.' }
})()

export const useApp = create<App>((set, get) => ({
  estado: inicial.estado,
  nav: { nivel: 'geral', secaoId: null },
  selecionada: null,
  hover: null,
  filtro: 'todas',
  aviso: inicial.aviso ?? null,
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
  exportar: () => {
    const hoje = est.hojeISO()
    const { texto, estado } = exportarEstado(get().estado, hoje)
    set({ estado })
    return { nome: `reparo-vagao-${estado.carro}-${hoje}.json`, texto }
  },
  importar: texto => {
    const r = importarEstado(texto, IDS, migrarId)
    if (!r.ok) { set({ aviso: r.erro }); return false }
    set({ estado: r.estado, aviso: r.aviso ?? 'Backup importado.', selecionada: null })
    return true
  },
  setFiltro: f => set({ filtro: f }),
  fecharAviso: () => set({ aviso: null }),
}))

useApp.subscribe((s, antes) => {
  if (s.estado === antes.estado) return
  const st = storage()
  try {
    if (st) salvar(st, s.estado)
  } catch {
    useApp.setState({ aviso: 'Não foi possível salvar no navegador. Exporte um backup agora.' })
  }
})

// Outra aba salvou: recarrega daqui em vez de sobrescrever as marcações dela no próximo save.
if (typeof window !== 'undefined')
  window.addEventListener('storage', e => {
    if (e.key !== CHAVE) return
    const st = storage()
    if (!st) return
    const r = carregar(st, IDS, migrarId)
    useApp.setState({ estado: r.estado, aviso: r.aviso ?? 'Os dados foram atualizados em outra aba; esta tela foi recarregada.' })
  })
