import { create } from 'zustand'
import { SECOES, migrarId } from '../dados/secoes'
import { VAGAO_POR_ID, VAGOES, comSecao, vagaoAberto, type Vagao, type VagaoAberto } from '../dados/vagoes'
import { listarChapas } from '../dominio/chapas'
import * as est from '../dominio/estado'
import { navegar, type EventoNav, type Nav } from '../dominio/navegacao'
import { carregar, exportar as exportarEstado, importar as importarEstado, salvar } from '../dominio/persistencia'
import type { Chapa, EstadoSalvo, Secao, Status } from '../dominio/tipos'
import * as nuvem from './nuvem'
import type { LinhaPlano } from './nuvem'

/** Todas as chapas do modelo (o Vagão 01 tem todas; os outros vagões, uma parte). */
export const CHAPAS: Chapa[] = listarChapas(SECOES)
const SECAO_POR_ID: Record<string, Secao> = Object.fromEntries(SECOES.map(s => [s.id, s]))
/** seção de cada chapa, por id da chapa */
export const SECAO_DE: Record<string, Secao> = Object.fromEntries(CHAPAS.map(c => [c.id, SECAO_POR_ID[c.secaoId]]))
export const CHAPA_POR_ID: Record<string, Chapa> = Object.fromEntries(CHAPAS.map(c => [c.id, c]))

/** 'concluida' filtra todas as terminadas (reparadas/trocadas e substituídas). */
export type Filtro = Status | 'todas'
export type Pagina = 'report' | 'modelo' | 'graficos'
/** situação da gravação no banco */
export type Sync = 'carregando' | 'ok' | 'salvando' | 'pendente' | 'offline'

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
  /** e-mail de quem está logado (só logado grava no banco) */
  usuario: string | null
  sync: Sync
  /** plano diário do report, por vagão */
  plano: Record<string, LinhaPlano[]>
  entrar(email: string, senha: string): Promise<string | null>
  sair(): Promise<void>
  salvarLinhaPlano(l: LinhaPlano): Promise<void>
  removerLinhaPlano(dia: string): Promise<void>
  /** troca o plano inteiro do vagão aberto (gerado pela timeline) */
  substituirPlano(linhas: LinhaPlano[]): Promise<void>
}

/** Sem login não se edita (quando o banco está ligado). Devolve true se pode seguir. */
function podeEditar(): boolean {
  if (!nuvem.ativo || useApp.getState().usuario) return true
  useApp.setState({ aviso: 'Entre com e-mail e senha para atualizar os dados.' })
  return false
}

function storage(): Storage | null {
  try { return window.localStorage } catch { return null }
}

function carregarVagao(v: Vagao): { estado: EstadoSalvo; aviso?: string } {
  const s = storage()
  return s ? carregar(s, v.ids, migrarId, v)
    : { estado: est.estadoVazio(v.carro), aviso: 'Este navegador não permite salvar dados; exporte um backup.' }
}

/* Endereço: #/vagao-02/report (padrão), #/vagao-02/modelo (3D) ou #/vagao-02/graficos. Cada vagão tem seu link. */
function lerHash(): { vagaoId: string; pagina: Pagina } {
  const [, v, p] = (typeof location !== 'undefined' ? location.hash : '').split('/')
  const pagina: Pagina = p === 'graficos' ? 'graficos' : p === 'modelo' ? 'modelo' : 'report'
  return { vagaoId: VAGAO_POR_ID[v] ? v : VAGOES[1].id, pagina }
}
function escreverHash(vagaoId: string, pagina: Pagina) {
  if (typeof history === 'undefined') return
  const h = `#/${vagaoId}/${pagina}`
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
  definirStatus: (id, s) => podeEditar() && set({ estado: est.definirStatus(get().estado, id, s, est.hojeISO()) }),
  definirData: (id, d) => podeEditar() && set({ estado: est.definirData(get().estado, id, d) }),
  definirObs: (id, o) => podeEditar() && set({ estado: est.definirObs(get().estado, id, o) }),
  adicionarDesvio: (secaoId, data, texto) =>
    podeEditar() && set({ estado: est.adicionarDesvio(get().estado, secaoId, { id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, data, texto }) }),
  removerDesvio: (secaoId, id) => podeEditar() && set({ estado: est.removerDesvio(get().estado, secaoId, id) }),
  exportar: () => {
    const hoje = est.hojeISO()
    const { texto, estado } = exportarEstado(get().estado, hoje)
    set({ estado })
    return { nome: `reparo-vagao-${estado.carro}-${hoje}.json`, texto }
  },
  importar: texto => {
    if (!podeEditar()) return false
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
    if (!podeEditar()) return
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
  usuario: null,
  sync: nuvem.ativo ? 'carregando' : 'ok',
  plano: {},
  entrar: async (email, senha) => {
    const erro = await nuvem.entrar(email, senha)
    if (!erro) set({ aviso: 'Pronto: alterações agora são salvas no banco.' })
    return erro
  },
  sair: async () => { await nuvem.sair(); set({ usuario: null }) },
  salvarLinhaPlano: async l => {
    if (!podeEditar()) return
    const id = get().vagaoId
    const lista = (get().plano[id] ?? []).filter(x => x.dia !== l.dia).concat(l).sort((a, b) => a.dia.localeCompare(b.dia))
    set({ plano: { ...get().plano, [id]: lista } })
    try { await nuvem.gravarLinhaPlano(id, l) } catch { set({ aviso: 'Não foi possível salvar o plano no banco. Tente de novo.' }) }
  },
  substituirPlano: async linhas => {
    if (!podeEditar()) return
    const id = get().vagaoId
    const antes = get().plano[id] ?? []
    set({ plano: { ...get().plano, [id]: linhas } })
    try {
      await nuvem.substituirPlano(id, linhas)
      set({ aviso: `Plano gerado: ${linhas.length} dias úteis.` })
    } catch {
      set({ plano: { ...get().plano, [id]: antes }, aviso: 'Não foi possível gravar o plano no banco. Tente de novo.' })
    }
  },
  removerLinhaPlano: async dia => {
    if (!podeEditar()) return
    const id = get().vagaoId
    set({ plano: { ...get().plano, [id]: (get().plano[id] ?? []).filter(x => x.dia !== dia) } })
    try { await nuvem.apagarLinhaPlano(id, dia) } catch { set({ aviso: 'Não foi possível remover do banco. Tente de novo.' }) }
  },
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
  if (!aplicandoRemoto && s.usuario) marcarPendente(s.vagaoId)
})

/* ---------- sincronização com o banco ----------
 * O navegador guarda uma cópia (localStorage) e a lista de vagões com alteração ainda não enviada.
 * Sem rede, a alteração fica pendente e é reenviada sozinha. Ao abrir, o banco vale mais que a cópia,
 * a não ser que haja alteração pendente deste aparelho. */
const CHAVE_PENDENTES = 'reparo-vagao:pendentes'
let aplicandoRemoto = false
let timer: ReturnType<typeof setTimeout> | undefined

function pendentes(): string[] {
  try { return JSON.parse(storage()?.getItem(CHAVE_PENDENTES) ?? '[]') } catch { return [] }
}
function setPendentes(ids: string[]) {
  try { storage()?.setItem(CHAVE_PENDENTES, JSON.stringify(ids)) } catch { /* sem espaço */ }
}
function marcarPendente(vagaoId: string) {
  setPendentes([...new Set([...pendentes(), vagaoId])])
  useApp.setState({ sync: 'salvando' })
  clearTimeout(timer)
  timer = setTimeout(enviarPendentes, 800)
}

function estadoDoVagao(id: string): EstadoSalvo {
  const s = useApp.getState()
  return id === s.vagaoId ? s.estado : s.outros[id] ?? carregarVagao(VAGAO_POR_ID[id]).estado
}

async function enviarPendentes() {
  const s = useApp.getState()
  if (!s.usuario) return
  const fila = pendentes().filter(id => VAGAO_POR_ID[id])
  if (!fila.length) { useApp.setState({ sync: 'ok' }); return }
  useApp.setState({ sync: 'salvando' })
  try {
    for (const id of fila) {
      await nuvem.gravarEstado(id, estadoDoVagao(id), s.usuario)
      setPendentes(pendentes().filter(x => x !== id))
    }
    useApp.setState({ sync: pendentes().length ? 'pendente' : 'ok' })
  } catch {
    useApp.setState({ sync: 'pendente' })
  }
}

/** Traz do banco os estados e o plano; não sobrescreve vagão com alteração pendente aqui. */
async function puxar() {
  let remotos: Record<string, unknown>
  let plano: Record<string, LinhaPlano[]>
  try {
    [remotos, plano] = await Promise.all([nuvem.lerEstados(), nuvem.lerPlano()])
  } catch {
    useApp.setState({ sync: pendentes().length ? 'pendente' : 'offline' })
    return
  }
  const fila = new Set(pendentes())
  const st = storage()
  aplicandoRemoto = true
  try {
    const s = useApp.getState()
    const outros = { ...s.outros }
    let estado = s.estado
    for (const v of VAGOES) {
      const bruto = remotos[v.id]
      if (!bruto || fila.has(v.id)) continue
      const r = importarEstado(JSON.stringify(bruto), v.ids, migrarId, v.carro)
      if (!r.ok) continue
      if (st) try { salvar(st, r.estado, v.chave) } catch { /* sem espaço */ }
      if (v.id === s.vagaoId) { if (JSON.stringify(r.estado) !== JSON.stringify(estado)) estado = r.estado }
      else outros[v.id] = r.estado
    }
    useApp.setState({ estado, outros, plano, sync: fila.size ? 'pendente' : 'ok' })
  } finally {
    aplicandoRemoto = false
  }
}

if (nuvem.ativo) {
  nuvem.sessaoAtual().then(sessao => {
    useApp.setState({ usuario: sessao?.user.email ?? null })
    puxar().then(enviarPendentes)
  })
  nuvem.aoMudarSessao(sessao => {
    const usuario = sessao?.user.email ?? null
    if (usuario === useApp.getState().usuario) return
    useApp.setState({ usuario })
    if (usuario) enviarPendentes()
  })
  window.addEventListener('online', () => enviarPendentes().then(puxar))
  window.addEventListener('focus', () => { if (!pendentes().length) puxar() })
  setInterval(() => { if (pendentes().length) enviarPendentes(); else puxar() }, 60_000)
}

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
