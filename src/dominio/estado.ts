import type { Marcas } from './avanco'
import type { RegistroChapa, Status } from './tipos'

const PENDENTE: RegistroChapa = { status: 'pendente', data: null, obs: '' }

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

export const registro = (m: Marcas, id: string): RegistroChapa => m[id] ?? PENDENTE

/** Novo status da chapa: a data é a da primeira conclusão e some se ela voltar atrás. */
export function comStatus(r: RegistroChapa, s: Status, hoje: string): RegistroChapa {
  const data = feita(s) ? (feita(r.status) && r.data ? r.data : hoje) : null
  return { ...r, status: s, data }
}
