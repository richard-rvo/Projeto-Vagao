import { estadoVazio } from './estado'
import type { EstadoSalvo, RegistroChapa } from './tipos'

export const CHAVE = 'reparo-vagao:v1'

const STATUS = new Set(['pendente', 'em-andamento', 'concluida'])
const DATA = /^\d{4}-\d{2}-\d{2}$/

type Validacao = { ok: true; estado: EstadoSalvo; desconhecidas: number } | { ok: false; erro: string }

function validar(bruto: unknown, ids: Set<string>): Validacao {
  if (!bruto || typeof bruto !== 'object') return { ok: false, erro: 'O arquivo não contém um backup válido.' }
  const o = bruto as Record<string, unknown>
  if (o.versao !== 1) return { ok: false, erro: 'Versão de backup não reconhecida.' }
  if (typeof o.carro !== 'string' || !o.chapas || typeof o.chapas !== 'object')
    return { ok: false, erro: 'O arquivo não contém um backup válido.' }
  const chapas: Record<string, RegistroChapa> = {}
  let desconhecidas = 0
  for (const [id, r] of Object.entries(o.chapas as Record<string, unknown>)) {
    const reg = r as Partial<RegistroChapa> | null
    if (!reg || typeof reg !== 'object' || !STATUS.has(reg.status as string))
      return { ok: false, erro: `Status inválido na chapa ${id}.` }
    if (reg.data != null && (typeof reg.data !== 'string' || !DATA.test(reg.data)))
      return { ok: false, erro: `Data inválida na chapa ${id}.` }
    if (!ids.has(id)) { desconhecidas++; continue }
    chapas[id] = { status: reg.status!, data: reg.data ?? null, obs: typeof reg.obs === 'string' ? reg.obs : '' }
  }
  const ultimoBackup = typeof o.ultimoBackup === 'string' && DATA.test(o.ultimoBackup) ? o.ultimoBackup : null
  return { ok: true, estado: { versao: 1, carro: o.carro, chapas, ultimoBackup }, desconhecidas }
}

const avisoDesconhecidas = (n: number) =>
  n === 1 ? '1 chapa desconhecida ignorada.' : `${n} chapas desconhecidas ignoradas.`

export function carregar(storage: Storage, ids: Set<string>): { estado: EstadoSalvo; aviso?: string } {
  let texto: string | null
  try {
    texto = storage.getItem(CHAVE)
  } catch {
    return { estado: estadoVazio(), aviso: 'Não foi possível ler os dados salvos neste navegador.' }
  }
  if (texto == null) return { estado: estadoVazio() }
  let v: Validacao
  try {
    v = validar(JSON.parse(texto), ids)
  } catch {
    v = { ok: false, erro: 'JSON inválido' }
  }
  if (!v.ok) {
    try { storage.setItem(CHAVE + ':corrompido', texto) } catch { /* sem espaço: segue */ }
    return { estado: estadoVazio(), aviso: 'Os dados salvos estavam corrompidos. Uma cópia foi guardada; importe um backup para recuperar.' }
  }
  return v.desconhecidas ? { estado: v.estado, aviso: avisoDesconhecidas(v.desconhecidas) } : { estado: v.estado }
}

export function salvar(storage: Storage, e: EstadoSalvo): void {
  storage.setItem(CHAVE, JSON.stringify(e))
}

export function exportar(e: EstadoSalvo, agoraISO: string): { texto: string; estado: EstadoSalvo } {
  const estado = { ...e, ultimoBackup: agoraISO }
  return { texto: JSON.stringify(estado, null, 2), estado }
}

export function importar(texto: string, ids: Set<string>):
  { ok: true; estado: EstadoSalvo; aviso?: string } | { ok: false; erro: string } {
  let bruto: unknown
  try {
    bruto = JSON.parse(texto)
  } catch {
    return { ok: false, erro: 'O arquivo não é um JSON válido.' }
  }
  const v = validar(bruto, ids)
  if (!v.ok) return v
  return v.desconhecidas ? { ok: true, estado: v.estado, aviso: avisoDesconhecidas(v.desconhecidas) } : { ok: true, estado: v.estado }
}

export function diasDesdeBackup(e: EstadoSalvo, hoje: string): number | null {
  if (!e.ultimoBackup) return null
  const dia = (s: string) => { const [a, m, d] = s.split('-').map(Number); return Date.UTC(a, m - 1, d) }
  return Math.round((dia(hoje) - dia(e.ultimoBackup)) / 86_400_000)
}
