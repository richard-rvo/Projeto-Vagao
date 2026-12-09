import type { Acao, Status } from '../dominio/tipos'

export const dataBR = (iso: string | null) => (iso ? iso.split('-').reverse().join('/') : '—')

export const corStatus = (s: Status, acao: Acao) =>
  s === 'concluida' ? (acao === 'reparo' ? 'var(--rp)' : 'var(--ok)') : s === 'em-andamento' ? 'var(--am)' : 'var(--em)'
