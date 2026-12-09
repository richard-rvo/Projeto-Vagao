import { dataValida, estadoVazio } from './estado'
import type { EstadoSalvo, RegistroChapa } from './tipos'

export const CHAVE = 'reparo-vagao:v1'

const STATUS = new Set(['pendente', 'em-andamento', 'concluida'])
type Validacao = { ok: true; estado: EstadoSalvo; desconhecidas: number; datasInvalidas: number; migradas: number } | { ok: false; erro: string }

/** Converte IDs de versões antigas do desenho para os atuais (padrão: nenhum). */
export type Migrar = (id: string) => string

function validar(bruto: unknown, ids: Set<string>, migrar: Migrar): Validacao {
  if (!bruto || typeof bruto !== 'object') return { ok: false, erro: 'O arquivo não contém um backup válido.' }
  const o = bruto as Record<string, unknown>
  if (o.versao !== 1) return { ok: false, erro: 'Versão de backup não reconhecida.' }
  if (typeof o.carro !== 'string' || !o.chapas || typeof o.chapas !== 'object')
    return { ok: false, erro: 'O arquivo não contém um backup válido.' }
  const chapas: Record<string, RegistroChapa> = {}
  let desconhecidas = 0
  let datasInvalidas = 0
  let migradas = 0
  for (const [idSalvo, r] of Object.entries(o.chapas as Record<string, unknown>)) {
    const id = migrar(idSalvo)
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
  return { ok: true, estado: { versao: 1, carro: o.carro, chapas, ultimoBackup }, desconhecidas, datasInvalidas, migradas }
}

function avisos(v: { desconhecidas: number; datasInvalidas: number }): string | undefined {
  const partes: string[] = []
  if (v.desconhecidas) partes.push(v.desconhecidas === 1 ? '1 chapa desconhecida ignorada.' : `${v.desconhecidas} chapas desconhecidas ignoradas.`)
  if (v.datasInvalidas) partes.push(v.datasInvalidas === 1 ? '1 data inválida foi apagada.' : `${v.datasInvalidas} datas inválidas foram apagadas.`)
  return partes.length ? partes.join(' ') : undefined
}

export function carregar(storage: Storage, ids: Set<string>, migrar: Migrar = id => id): { estado: EstadoSalvo; aviso?: string } {
  let texto: string | null
  try {
    texto = storage.getItem(CHAVE)
  } catch {
    return { estado: estadoVazio(), aviso: 'Não foi possível ler os dados salvos neste navegador.' }
  }
  if (texto == null) return { estado: estadoVazio() }
  let v: Validacao
  try {
    v = validar(JSON.parse(texto), ids, migrar)
  } catch {
    v = { ok: false, erro: 'JSON inválido' }
  }
  if (!v.ok) {
    try { storage.setItem(CHAVE + ':corrompido', texto) } catch { /* sem espaço: segue */ }
    return { estado: estadoVazio(), aviso: 'Os dados salvos estavam corrompidos. Uma cópia foi guardada; importe um backup para recuperar.' }
  }
  if (v.migradas) {
    try { storage.setItem(CHAVE + ':antes-migracao', texto) } catch { /* sem espaço: segue */ }
  }
  if (v.desconhecidas) {
    try { storage.setItem(CHAVE + ':antes-limpeza', texto) } catch { /* sem espaço: segue */ }
  }
  const aviso = avisos(v)
  return aviso ? { estado: v.estado, aviso } : { estado: v.estado }
}

export function salvar(storage: Storage, e: EstadoSalvo): void {
  storage.setItem(CHAVE, JSON.stringify(e))
}

export function exportar(e: EstadoSalvo, agoraISO: string): { texto: string; estado: EstadoSalvo } {
  const estado = { ...e, ultimoBackup: agoraISO }
  return { texto: JSON.stringify(estado, null, 2), estado }
}

export function importar(texto: string, ids: Set<string>, migrar: Migrar = id => id):
  { ok: true; estado: EstadoSalvo; aviso?: string } | { ok: false; erro: string } {
  let bruto: unknown
  try {
    bruto = JSON.parse(texto)
  } catch {
    return { ok: false, erro: 'O arquivo não é um JSON válido.' }
  }
  const v = validar(bruto, ids, migrar)
  if (!v.ok) return v
  const aviso = avisos(v)
  return aviso ? { ok: true, estado: v.estado, aviso } : { ok: true, estado: v.estado }
}

export function diasDesdeBackup(e: EstadoSalvo, hoje: string): number | null {
  if (!e.ultimoBackup) return null
  const dia = (s: string) => { const [a, m, d] = s.split('-').map(Number); return Date.UTC(a, m - 1, d) }
  return Math.round((dia(hoje) - dia(e.ultimoBackup)) / 86_400_000)
}
