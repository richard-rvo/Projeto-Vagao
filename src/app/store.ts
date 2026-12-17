import { create } from 'zustand'
import { SECOES } from '../dados/secoes'
import { VAGAO_POR_ID, VAGOES, type Vagao } from '../dados/vagoes'
import type { LinhaDiario, Marcas } from '../dominio/avanco'
import { listarChapas } from '../dominio/chapas'
import { DADOS_VAZIOS, aplicar, enfileirar, lerJson, lerRemoto, migracao, semEnviadas, type Dados, type Op } from '../dominio/dados'
import { comStatus, dataValida, hojeISO, registro } from '../dominio/estado'
import { opsDoRegistro, type LinhaRegistro } from '../dominio/registro'
import { navegar, type EventoNav, type Nav } from '../dominio/navegacao'
import type { Chapa, RegistroChapa, Secao, Status } from '../dominio/tipos'
import * as planilha from './planilha'

/** Todas as chapas do modelo. */
const CHAPAS: Chapa[] = listarChapas(SECOES)
const SECAO_POR_ID: Record<string, Secao> = Object.fromEntries(SECOES.map(s => [s.id, s]))
/** seção de cada chapa, por id da chapa */
export const SECAO_DE: Record<string, Secao> = Object.fromEntries(CHAPAS.map(c => [c.id, SECAO_POR_ID[c.secaoId]]))
export const CHAPA_POR_ID: Record<string, Chapa> = Object.fromEntries(CHAPAS.map(c => [c.id, c]))

export type Pagina = 'report' | 'modelo' | 'timeline' | 'registro'
/** situação da gravação ('local' = sem planilha configurada) */
export type Sync = 'local' | 'carregando' | 'ok' | 'salvando' | 'offline' | 'senha'
const MAX_TEXTO = 500

export interface App {
  vagaoId: string
  pagina: Pagina
  dados: Dados
  /** dia que as chapas marcadas recebem (hoje, ou o dia que está sendo lançado) */
  diaRegistro: string
  nav: Nav
  selecionada: string | null
  hover: string | null
  /** vagão sob o mouse, na cena */
  hoverVagao: string | null
  aviso: string | null
  sync: Sync
  /** senha de edição (null = bloqueado; '' = sem planilha, nada a proteger) */
  senha: string | null
  /** o painel da senha está aberto */
  pedirSenha: boolean
  enviar(ev: EventoNav): void
  selecionar(id: string | null): void
  setHover(id: string | null): void
  setHoverVagao(id: string | null): void
  definirStatus(id: string, s: Status): void
  definirData(id: string, d: string): void
  definirObs(id: string, obs: string): void
  definirDia(dia: string, campo: Partial<LinhaDiario>, vagaoId?: string): void
  definirDiaRegistro(dia: string): void
  /** troca um registro do dia (ou cria, se `antes` é null, ou apaga, se `depois` é null) */
  salvarRegistro(antes: LinhaRegistro | null, depois: LinhaRegistro | null): boolean
  /** confere a senha na planilha e libera a edição; devolve o erro, se houver */
  liberar(senha: string): Promise<string | null>
  bloquear(): void
  abrirSenha(): void
  fecharSenha(): void
  trocarVagao(id: string): void
  /** troca para o vagão e já aproxima a câmera dele */
  abrirVagao(id: string): void
  /** toggle do 3D: os dois vagões ou um só, enquadrado */
  verVagao(id: string): void
  irPagina(p: Pagina): void
  fecharAviso(): void
}

/* ---------- cópia no navegador ---------- */
const CHAVE_DADOS = 'reparo-vagao:dados'
const CHAVE_FILA = 'reparo-vagao:fila'
const CHAVE_MIGRADO = 'reparo-vagao:migrado'
const CHAVE_SENHA = 'reparo-vagao:senha'
/** chaves da versão anterior (só lidas) */
const ANTIGAS: Record<string, string> = { 'vagao-01': 'reparo-vagao:v1', 'vagao-02': 'reparo-vagao-02:v1' }

function ler(chave: string): string | null {
  try { return window.localStorage.getItem(chave) } catch { return null }
}
function guardar(chave: string, valor: unknown) {
  try {
    window.localStorage.setItem(chave, JSON.stringify(valor))
  } catch {
    useApp.setState({ aviso: 'Não foi possível salvar neste navegador.' })
  }
}
const lerDados = () => lerJson<Dados | null>(ler(CHAVE_DADOS), null)
const lerSenha = () => (planilha.ativo ? lerJson<string | null>(ler(CHAVE_SENHA), null) : '')
const lerFila = () => lerJson<Op[]>(ler(CHAVE_FILA), [])

function marcasAntigas(): Record<string, Marcas> {
  const linhas = Object.entries(ANTIGAS).flatMap(([vagao, chave]) => {
    const salvo = lerJson<{ versao?: number; chapas?: Record<string, RegistroChapa> } | null>(ler(chave), null)
    return salvo?.versao === 2 ? Object.entries(salvo.chapas ?? {}).map(([chapa, r]) => ({ ...r, vagao, chapa })) : []
  })
  return lerRemoto({ chapas: linhas, diario: [] }).chapas
}

/* ---------- endereço: o 3D é a página inicial e fica sem hash; #/vagao-02/report, #/registro ou #/timeline ---------- */
function lerHash(): { vagaoId: string | null; pagina: Pagina } {
  const [, v, p] = (typeof location !== 'undefined' ? location.hash : '').split('/')
  if (v === 'timeline' || v === 'registro') return { vagaoId: null, pagina: v }
  return { vagaoId: VAGAO_POR_ID[v] ? v : null, pagina: p === 'report' ? 'report' : 'modelo' }
}
function escreverHash(vagaoId: string, pagina: Pagina) {
  if (typeof history === 'undefined') return
  const h = pagina === 'modelo' ? '' : pagina === 'timeline' || pagina === 'registro' ? `#/${pagina}` : `#/${vagaoId}/${pagina}`
  if (location.hash !== h) history.replaceState(null, '', location.pathname + location.search + h)
}

const rota = lerHash()

export const useApp = create<App>((set, get) => {
  /** aplica na tela, guarda no navegador e põe na fila da planilha */
  const registrar = (op: Op) => {
    if (get().senha === null) { set({ pedirSenha: true }); return }
    const dados = aplicar(get().dados, [op])
    set({ dados })
    guardar(CHAVE_DADOS, dados)
    guardar(CHAVE_FILA, enfileirar(lerFila(), op))
    if (planilha.ativo) { set({ sync: 'salvando' }); agendar() }
  }
  const marcar = (chapa: string, muda: (r: RegistroChapa) => RegistroChapa) => {
    const { vagaoId: vagao, dados } = get()
    registrar({ aba: 'Chapas', vagao, chapa, ...muda(registro(dados.chapas[vagao] ?? {}, chapa)) })
  }

  return {
    vagaoId: rota.vagaoId ?? VAGOES[1].id,
    pagina: rota.pagina,
    dados: lerDados() ?? aplicar(DADOS_VAZIOS, migracao(marcasAntigas(), DADOS_VAZIOS)),
    diaRegistro: hojeISO(),
    nav: { nivel: 'geral', secaoId: null },
    selecionada: null,
    hover: null,
    hoverVagao: null,
    aviso: null,
    sync: planilha.ativo ? 'carregando' : 'local',
    senha: lerSenha(),
    pedirSenha: false,
    enviar: ev => {
      const nav = navegar(get().nav, ev)
      if (nav === get().nav) return
      set({ nav, selecionada: null, hover: null })
    },
    selecionar: id => set({ selecionada: id }),
    setHover: id => { if (get().hover !== id) set({ hover: id }) },
    setHoverVagao: id => { if (get().hoverVagao !== id) set({ hoverVagao: id }) },
    definirStatus: (id, s) => marcar(id, r => comStatus(r, s, get().diaRegistro)),
    definirData: (id, data) => { if (dataValida(data)) marcar(id, r => ({ ...r, data })) },
    definirObs: (id, obs) => marcar(id, r => ({ ...r, obs: obs.slice(0, MAX_TEXTO) })),
    definirDia: (dia, campo, vagao = get().vagaoId) => {
      const { dados } = get()
      const linha: LinhaDiario = { ...(dados.diario[vagao]?.[dia] ?? { planejado: null, desvio: '' }), ...campo }
      registrar({ aba: 'Diario', vagao, dia, planejado: linha.planejado, desvio: linha.desvio.slice(0, MAX_TEXTO) })
    },
    definirDiaRegistro: dia => { if (dataValida(dia)) set({ diaRegistro: dia }) },
    salvarRegistro: (antes, depois) => {
      if (get().senha === null) { set({ pedirSenha: true }); return false }
      if (depois && !dataValida(depois.dia)) return false
      const texto = depois && { ...depois, texto: depois.texto.trim().slice(0, MAX_TEXTO) }
      opsDoRegistro(get().dados, antes, texto).forEach(registrar)
      return true
    },
    liberar: async senha => {
      const s = senha.trim()
      if (!s) return 'Digite a senha.'
      try {
        if (planilha.ativo) await planilha.entrar(s)
      } catch (e) {
        if (e instanceof planilha.SenhaIncorreta) return 'Senha incorreta.'
        if (e instanceof planilha.ErroDoScript) return e.message === 'Pedido inválido.' ? 'A planilha ainda não pede senha: atualize o script (planilha/README.md).' : e.message
        return 'Não foi possível falar com a planilha. Tente de novo.'
      }
      guardar(CHAVE_SENHA, s)
      set({ senha: s, pedirSenha: false, aviso: null })
      if (lerFila().length) { set({ sync: 'salvando' }); agendar() }
      return null
    },
    bloquear: () => esquecerSenha(),
    abrirSenha: () => set({ pedirSenha: true }),
    fecharSenha: () => set({ pedirSenha: false }),
    trocarVagao: id => {
      if (id === get().vagaoId || !VAGAO_POR_ID[id]) return
      set({ vagaoId: id, nav: { nivel: 'geral', secaoId: null }, selecionada: null, hover: null, hoverVagao: null })
    },
    abrirVagao: id => {
      get().trocarVagao(id)
      get().enviar({ tipo: get().nav.nivel === 'secao' ? 'voltar' : 'clicarCarro' })
    },
    verVagao: id => {
      if (id !== 'ambos') { get().abrirVagao(id); return }
      while (get().nav.nivel !== 'geral') get().enviar({ tipo: 'voltar' })
    },
    irPagina: p => { if (p !== get().pagina) set({ pagina: p, selecionada: null, hover: null }) },
    fecharAviso: () => set({ aviso: null }),
  }
})

/** Para campos de texto: só leitura enquanto bloqueado, e clicar neles pede a senha. */
export const useTrava = () => {
  const bloqueado = useApp(s => s.senha === null)
  return bloqueado ? { readOnly: true, onFocus: useApp.getState().abrirSenha } : {}
}

/** Trava a edição neste navegador (o que está na fila espera a próxima liberação). */
function esquecerSenha() {
  try { window.localStorage.removeItem(CHAVE_SENHA) } catch { /* sem armazenamento: só some da tela */ }
  useApp.setState({ senha: planilha.ativo ? null : '' })
}

export const useVagao = (id?: string): Vagao => VAGAO_POR_ID[useApp(s => id ?? s.vagaoId)]
const SEM_MARCAS: Marcas = {}
/** Marcações de um vagão (o aberto, se não informado). */
export const useMarcas = (vagaoId?: string): Marcas => useApp(s => s.dados.chapas[vagaoId ?? s.vagaoId]) ?? SEM_MARCAS

useApp.subscribe((s, antes) => {
  if (s.vagaoId !== antes.vagaoId || s.pagina !== antes.pagina) escreverHash(s.vagaoId, s.pagina)
})

/* ---------- planilha ----------
 * A planilha vale mais que a cópia local; o que ainda não foi enviado (a fila) é reaplicado por
 * cima. Sem rede, a fila espera e é reenviada sozinha. */
let ocupado = false
let timer: ReturnType<typeof setTimeout> | undefined

function agendar() {
  clearTimeout(timer)
  timer = setTimeout(sincronizar, 800)
}

async function sincronizar() {
  if (ocupado) return
  ocupado = true
  let falhou = false
  try {
    const remoto = await planilha.ler()
    if (!ler(CHAVE_MIGRADO)) {
      // uma vez: o que só existia neste navegador sobe (sem passar por cima de edições novas)
      guardar(CHAVE_FILA, [...migracao(marcasAntigas(), remoto), ...lerFila()].reduce(enfileirar, []))
      guardar(CHAVE_MIGRADO, true)
    }
    const dados = aplicar(remoto, lerFila())
    if (JSON.stringify(dados) !== JSON.stringify(useApp.getState().dados)) useApp.setState({ dados })
    guardar(CHAVE_DADOS, dados)
    const envio = lerFila()
    const senha = useApp.getState().senha
    if (envio.length && senha === null) {
      falhou = true
      useApp.setState({ sync: 'senha' })
    } else if (envio.length) {
      useApp.setState({ sync: 'salvando' })
      await planilha.gravar(envio, senha ?? '')
      guardar(CHAVE_FILA, semEnviadas(lerFila(), envio))
    }
    if (!falhou) useApp.setState({ sync: lerFila().length ? 'salvando' : 'ok' })
  } catch (e) {
    falhou = true
    if (e instanceof planilha.SenhaIncorreta) {
      esquecerSenha()
      useApp.setState({ sync: 'senha', aviso: 'A senha mudou. Digite a nova senha para salvar o que falta.' })
    } else useApp.setState({ sync: 'offline' })
  } finally {
    ocupado = false
    // o que mudou durante o envio vai em seguida; com falha, espera o intervalo
    if (!falhou && lerFila().length) agendar()
  }
}

if (planilha.ativo) {
  sincronizar()
  window.addEventListener('online', sincronizar)
  window.addEventListener('focus', sincronizar)
  setInterval(sincronizar, 60_000)
}

if (typeof window !== 'undefined') {
  escreverHash(useApp.getState().vagaoId, rota.pagina)
  // outra aba salvou: recarrega daqui em vez de sobrescrever no próximo save
  window.addEventListener('storage', e => {
    const dados = e.key === CHAVE_DADOS ? lerDados() : null
    if (dados) useApp.setState({ dados })
  })
  // link colado ou voltar/avançar do navegador
  window.addEventListener('hashchange', () => {
    const h = lerHash()
    if (h.vagaoId) useApp.getState().trocarVagao(h.vagaoId)
    useApp.getState().irPagina(h.pagina)
  })
}
