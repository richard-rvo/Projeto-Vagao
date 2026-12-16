import type { Acao, Status } from '../dominio/tipos'

export const dataBR = (iso: string | null) => (iso ? iso.split('-').reverse().join('/') : '—')
/** 2026-12-10 → 10/12 (eixos e listas curtas) */
export const diaMes = (iso: string) => iso.slice(8, 10) + '/' + iso.slice(5, 7)

export const corStatus = (s: Status, acao: Acao) =>
  s === 'concluida' ? (acao === 'reparo' ? 'var(--rp)' : 'var(--ok)')
    : s === 'substituida' ? 'var(--sb)' : s === 'em-andamento' ? 'var(--am)' : 'var(--em)'

/** Percentual com 1 casa, à brasileira: 18.2 → "18,2%". */
export const pctBR = (n: number) => `${n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`
export const sinal = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0')
export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

/** Quanto o início real se afastou do publicado. */
export const antecipacao = (dias: number) =>
  dias ? `${plural(Math.abs(dias), 'dia', 'dias')} ${dias > 0 ? 'antes' : 'depois'}` : 'na data publicada'
