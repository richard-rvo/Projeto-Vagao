import type { Marcas } from './avanco'
import { feita, registro } from './estado'
import type { Acao, Chapa, Status } from './tipos'

/** `concluidas` conta todas as chapas terminadas; `substituidas` é a parte delas que foi trocada por nova. */
export interface Progresso { concluidas: number; substituidas: number; emAndamento: number; total: number; pct: number }

export function progresso(chapas: Chapa[], m: Marcas): Progresso {
  let concluidas = 0
  let substituidas = 0
  let emAndamento = 0
  for (const c of chapas) {
    const s = registro(m, c.id).status
    if (feita(s)) concluidas++
    if (s === 'substituida') substituidas++
    else if (s === 'em-andamento') emAndamento++
  }
  const total = chapas.length
  return { concluidas, substituidas, emAndamento, total, pct: total ? Math.round((concluidas / total) * 100) : 0 }
}

export function progressoPorSecao(chapas: Chapa[], m: Marcas): Record<string, Progresso> {
  const grupos: Record<string, Chapa[]> = {}
  for (const c of chapas) (grupos[c.secaoId] ??= []).push(c)
  return Object.fromEntries(Object.entries(grupos).map(([id, cs]) => [id, progresso(cs, m)]))
}

export function rotuloStatus(s: Status, acao: Acao): string {
  if (s === 'concluida') return acao === 'reparo' ? 'Reparada' : 'Trocada'
  if (s === 'substituida') return 'Substituída'
  return s === 'em-andamento' ? 'Em andamento' : 'Pendente'
}

/** Status que cada ação oferece: só as chapas de fundo (reparo) podem ser substituídas. */
export const statusDa = (acao: Acao): Status[] =>
  acao === 'reparo' ? ['pendente', 'em-andamento', 'concluida', 'substituida'] : ['pendente', 'em-andamento', 'concluida']
