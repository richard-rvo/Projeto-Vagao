import { registro } from './estado'
import type { Acao, Chapa, EstadoSalvo, Status } from './tipos'

export interface Progresso { concluidas: number; emAndamento: number; total: number; pct: number }

export function progresso(chapas: Chapa[], e: EstadoSalvo): Progresso {
  let concluidas = 0
  let emAndamento = 0
  for (const c of chapas) {
    const s = registro(e, c.id).status
    if (s === 'concluida') concluidas++
    else if (s === 'em-andamento') emAndamento++
  }
  const total = chapas.length
  return { concluidas, emAndamento, total, pct: total ? Math.round((concluidas / total) * 100) : 0 }
}

export function progressoPorSecao(chapas: Chapa[], e: EstadoSalvo): Record<string, Progresso> {
  const grupos: Record<string, Chapa[]> = {}
  for (const c of chapas) (grupos[c.secaoId] ??= []).push(c)
  return Object.fromEntries(Object.entries(grupos).map(([id, cs]) => [id, progresso(cs, e)]))
}

export function rotuloStatus(s: Status, acao: Acao): string {
  if (s === 'concluida') return acao === 'reparo' ? 'Reparada' : 'Trocada'
  return s === 'em-andamento' ? 'Em andamento' : 'Pendente'
}
