import type { Filtro } from '../app/store'
import { feita } from '../dominio/estado'
import type { Acao, Grupo, Status } from '../dominio/tipos'

export const dataBR = (iso: string | null) => (iso ? iso.split('-').reverse().join('/') : '—')
/** 2026-12-10 → 10/12 (eixos e listas curtas) */
export const diaMes = (iso: string) => iso.slice(8, 10) + '/' + iso.slice(5, 7)

export const corStatus = (s: Status, acao: Acao) =>
  s === 'concluida' ? (acao === 'reparo' ? 'var(--rp)' : 'var(--ok)')
    : s === 'substituida' ? 'var(--sb)' : s === 'em-andamento' ? 'var(--am)' : 'var(--em)'

/** Percentual com 1 casa, à brasileira: pctBR(1, 212) → "0,5%". */
export const pctBR = (n: number, total: number) =>
  total ? `${((n * 100) / total).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%` : '—'

export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

export const GRUPOS: [Grupo, string][] = [['frente', 'Frente'], ['lados', 'Lados'], ['fundo', 'Chapas de fundo']]

/** 'concluida' no filtro = todas as terminadas (reparadas/trocadas e substituídas). */
export const passaFiltro = (s: Status, f: Filtro) => f === 'todas' || (f === 'concluida' ? feita(s) : s === f)
