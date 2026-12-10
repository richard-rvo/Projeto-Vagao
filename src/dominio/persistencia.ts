import { dataValida, estadoVazio } from './estado'
import type { Desvio, EstadoSalvo, RegistroChapa } from './tipos'

/** Chave do Vagão 01 (a original). Cada vagão tem a sua (dados/vagoes.ts). */
export const CHAVE = 'reparo-vagao:v1'
const VERSOES = new Set([1, 2])

const STATUS = new Set(['pendente', 'em-andamento', 'concluida', 'substituida'])
type Validacao = { ok: true; estado: EstadoSalvo; desconhecidas: number; datasInvalidas: number; migradas: number } | { ok: false; erro: string }

/** Converte IDs de versões antigas do desenho para os atuais (padrão: nenhum). Recebe a versão salva. */
export type Migrar = (id: string, versao: number) => string

function lerDesvios(bruto: unknown): Record<string, Desvio[]> {
  if (!bruto || typeof bruto !== 'object') return {}
  const out: Record<string, Desvio[]> = {}
  for (const [secao, lista] of Object.entries(bruto as Record<string, unknown>)) {
    if (!Array.isArray(lista)) continue
    const ok = lista.filter((d): d is Desvio => !!d && typeof d === 'object' && typeof d.id === 'string'
      && typeof d.texto === 'string' && typeof d.data === 'string' && dataValida(d.data))
      .map(d => ({ id: d.id, data: d.data, texto: d.texto }))
    if (ok.length) out[secao] = ok
  }
  return out
}

/** Lista de seções ligadas: só textos, sem repetição; vazia ou inválida = usar o padrão do vagão. */
function lerSecoes(bruto: unknown): string[] | undefined {
  if (!Array.isArray(bruto)) return undefined
  const ids = [...new Set(bruto.filter((x): x is string => typeof x === 'string'))]
  return ids.length ? ids : undefined
}

function validar(bruto: unknown, ids: Set<string>, migrar: Migrar): Validacao {
  if (!bruto || typeof bruto !== 'object') return { ok: false, erro: 'O arquivo não contém um backup válido.' }
  const o = bruto as Record<string, unknown>
  if (!VERSOES.has(o.versao as number)) return { ok: false, erro: 'Versão de backup não reconhecida.' }
  const versao = o.versao as number
  if (typeof o.carro !== 'string' || !o.chapas || typeof o.chapas !== 'object')
    return { ok: false, erro: 'O arquivo não contém um backup válido.' }
  const chapas: Record<string, RegistroChapa> = {}
  let desconhecidas = 0
  let datasInvalidas = 0
  let migradas = 0
  for (const [idSalvo, r] of Object.entries(o.chapas as Record<string, unknown>)) {
    const id = migrar(idSalvo, versao)
    if (id !== idSalvo) migradas++
    const reg = r as Partial<RegistroChapa> | null
    if (!reg || typeof reg !== 'object' || !STATUS.has(reg.status as string))
      return { ok: false, erro: `Status inválido na chapa ${id}.` }
    if (!ids.has(id)) { desconhecidas++; continue }
    // Uma data ruim não pode derrubar o arquivo inteiro: descarta só a data.
    let data: string | null = null
    if (reg.data != null) {
      if (typeof reg.data === 'string' && dataValida(reg.data)) data = reg.data
      else datasInvalidas++
    }
    chapas[id] = { status: reg.status!, data, obs: typeof reg.obs === 'string' ? reg.obs : '' }
  }
  const ultimoBackup = typeof o.ultimoBackup === 'string' && dataValida(o.ultimoBackup) ? o.ultimoBackup : null
  const estado: EstadoSalvo = { versao: 2, carro: o.carro, chapas, desvios: lerDesvios(o.desvios), ultimoBackup }
  const secoes = lerSecoes(o.secoes)
  if (secoes) estado.secoes = secoes
  return { ok: true, estado, desconhecidas, datasInvalidas, migradas }
}

function avisos(v: { desconhecidas: number; datasInvalidas: number }): string | undefined {
  const partes: string[] = []
  if (v.desconhecidas) partes.push(v.desconhecidas === 1 ? '1 chapa desconhecida ignorada.' : `${v.desconhecidas} chapas desconhecidas ignoradas.`)
  if (v.datasInvalidas) partes.push(v.datasInvalidas === 1 ? '1 data inválida foi apagada.' : `${v.datasInvalidas} datas inválidas foram apagadas.`)
  return partes.length ? partes.join(' ') : undefined
}

/** Onde e de qual carro são os dados (um por vagão). */
export interface Destino { chave: string; carro: string }
const V01: Destino = { chave: CHAVE, carro: 'QC-01' }

export function carregar(storage: Storage, ids: Set<string>, migrar: Migrar = id => id, destino: Destino = V01):
  { estado: EstadoSalvo; aviso?: string } {
  const { chave, carro } = destino
  let texto: string | null
  try {
    texto = storage.getItem(chave)
  } catch {
    return { estado: estadoVazio(carro), aviso: 'Não foi possível ler os dados salvos neste navegador.' }
  }
  if (texto == null) return { estado: estadoVazio(carro) }
  let v: Validacao
  try {
    v = validar(JSON.parse(texto), ids, migrar)
  } catch {
    v = { ok: false, erro: 'JSON inválido' }
  }
  if (!v.ok) {
    try { storage.setItem(chave + ':corrompido', texto) } catch { /* sem espaço: segue */ }
    return { estado: estadoVazio(carro), aviso: 'Os dados salvos estavam corrompidos. Uma cópia foi guardada; importe um backup para recuperar.' }
  }
  if (v.migradas) {
    try { storage.setItem(chave + ':antes-migracao', texto) } catch { /* sem espaço: segue */ }
  }
  if (v.desconhecidas) {
    try { storage.setItem(chave + ':antes-limpeza', texto) } catch { /* sem espaço: segue */ }
  }
  const aviso = avisos(v)
  return aviso ? { estado: v.estado, aviso } : { estado: v.estado }
}

export function salvar(storage: Storage, e: EstadoSalvo, chave = CHAVE): void {
  storage.setItem(chave, JSON.stringify(e))
}

export function exportar(e: EstadoSalvo, agoraISO: string): { texto: string; estado: EstadoSalvo } {
  const estado = { ...e, ultimoBackup: agoraISO }
  return { texto: JSON.stringify(estado, null, 2), estado }
}

/** `carro`: se informado, recusa backup de outro carro (evita gravar o Vagão 01 por cima do 02). */
export function importar(texto: string, ids: Set<string>, migrar: Migrar = id => id, carro?: string):
  { ok: true; estado: EstadoSalvo; aviso?: string } | { ok: false; erro: string } {
  let bruto: unknown
  try {
    bruto = JSON.parse(texto)
  } catch {
    return { ok: false, erro: 'O arquivo não é um JSON válido.' }
  }
  const v = validar(bruto, ids, migrar)
  if (!v.ok) return v
  if (carro && v.estado.carro !== carro)
    return { ok: false, erro: `Este backup é do carro ${v.estado.carro}. Selecione o vagão certo antes de importar.` }
  const aviso = avisos(v)
  return aviso ? { ok: true, estado: v.estado, aviso } : { ok: true, estado: v.estado }
}

export function diasDesdeBackup(e: EstadoSalvo, hoje: string): number | null {
  if (!e.ultimoBackup) return null
  const dia = (s: string) => { const [a, m, d] = s.split('-').map(Number); return Date.UTC(a, m - 1, d) }
  return Math.round((dia(hoje) - dia(e.ultimoBackup)) / 86_400_000)
}
