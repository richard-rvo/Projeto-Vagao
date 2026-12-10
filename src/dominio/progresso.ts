import { feita, registro } from './estado'
import type { Acao, Chapa, EstadoSalvo, Status } from './tipos'

/** `concluidas` conta todas as chapas terminadas; `substituidas` é a parte delas que foi trocada por nova. */
export interface Progresso { concluidas: number; substituidas: number; emAndamento: number; total: number; pct: number }

export function progresso(chapas: Chapa[], e: EstadoSalvo): Progresso {
  let concluidas = 0
  let substituidas = 0
  let emAndamento = 0
  for (const c of chapas) {
    const s = registro(e, c.id).status
    if (feita(s)) concluidas++
    if (s === 'substituida') substituidas++
    else if (s === 'em-andamento') emAndamento++
  }
  const total = chapas.length
  return { concluidas, substituidas, emAndamento, total, pct: total ? Math.round((concluidas / total) * 100) : 0 }
}

export function progressoPorSecao(chapas: Chapa[], e: EstadoSalvo): Record<string, Progresso> {
  const grupos: Record<string, Chapa[]> = {}
  for (const c of chapas) (grupos[c.secaoId] ??= []).push(c)
  return Object.fromEntries(Object.entries(grupos).map(([id, cs]) => [id, progresso(cs, e)]))
}

export function rotuloStatus(s: Status, acao: Acao): string {
  if (s === 'concluida') return acao === 'reparo' ? 'Reparada' : 'Trocada'
  if (s === 'substituida') return 'Substituída'
  return s === 'em-andamento' ? 'Em andamento' : 'Pendente'
}

/** Status que cada ação oferece: só as chapas de fundo (reparo) podem ser substituídas. */
export const statusDa = (acao: Acao): Status[] =>
  acao === 'reparo' ? ['pendente', 'em-andamento', 'concluida', 'substituida'] : ['pendente', 'em-andamento', 'concluida']

export interface PontoEvolucao { data: string; noDia: number; acumulado: number }

/** Chapas terminadas por data de conclusão, acumuladas (só datas com conclusão). */
export function evolucao(chapas: Chapa[], e: EstadoSalvo): PontoEvolucao[] {
  const porDia: Record<string, number> = {}
  for (const c of chapas) {
    const r = registro(e, c.id)
    if (feita(r.status) && r.data) porDia[r.data] = (porDia[r.data] ?? 0) + 1
  }
  let acumulado = 0
  return Object.keys(porDia).sort().map(data => ({ data, noDia: porDia[data], acumulado: (acumulado += porDia[data]) }))
}
