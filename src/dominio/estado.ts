import type { Desvio, EstadoSalvo, RegistroChapa, Status } from './tipos'

const PADRAO: RegistroChapa = { status: 'pendente', data: null, obs: '' }

export function estadoVazio(carro = 'QC-01'): EstadoSalvo {
  return { versao: 2, carro, chapas: {}, desvios: {}, ultimoBackup: null }
}

/** Chapa terminada: reparada/trocada ou substituída. */
export const feita = (s: Status) => s === 'concluida' || s === 'substituida'

/** Data de hoje no fuso local, YYYY-MM-DD (nunca toISOString, que usa UTC). */
export function hojeISO(agora: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${agora.getFullYear()}-${p(agora.getMonth() + 1)}-${p(agora.getDate())}`
}

/** Data real no formato AAAA-MM-DD (rejeita ano de 5 dígitos, 2026-13-45, 2026-02-30). */
export function dataValida(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const [a, m, d] = s.split('-').map(Number)
  const dt = new Date(Date.UTC(a, m - 1, d))
  return dt.getUTCFullYear() === a && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

export function registro(e: EstadoSalvo, id: string): RegistroChapa {
  return e.chapas[id] ?? PADRAO
}

function comRegistro(e: EstadoSalvo, id: string, r: RegistroChapa): EstadoSalvo {
  const chapas = { ...e.chapas }
  if (r.status === 'pendente' && !r.obs) delete chapas[id]
  else chapas[id] = r
  return { ...e, chapas }
}

export function definirStatus(e: EstadoSalvo, id: string, s: Status, hoje: string): EstadoSalvo {
  const r = registro(e, id)
  const data = feita(s) ? (feita(r.status) && r.data ? r.data : hoje) : null
  return comRegistro(e, id, { ...r, status: s, data })
}

export function definirData(e: EstadoSalvo, id: string, data: string | null): EstadoSalvo {
  if (data !== null && !dataValida(data)) return e
  return comRegistro(e, id, { ...registro(e, id), data })
}

export function definirObs(e: EstadoSalvo, id: string, obs: string): EstadoSalvo {
  return comRegistro(e, id, { ...registro(e, id), obs })
}

export function adicionarDesvio(e: EstadoSalvo, secaoId: string, d: Desvio): EstadoSalvo {
  const texto = d.texto.trim()
  if (!texto || !dataValida(d.data)) return e
  return { ...e, desvios: { ...e.desvios, [secaoId]: [...(e.desvios[secaoId] ?? []), { ...d, texto }] } }
}

export function removerDesvio(e: EstadoSalvo, secaoId: string, id: string): EstadoSalvo {
  const resto = (e.desvios[secaoId] ?? []).filter(d => d.id !== id)
  const desvios = { ...e.desvios }
  if (resto.length) desvios[secaoId] = resto
  else delete desvios[secaoId]
  return { ...e, desvios }
}
