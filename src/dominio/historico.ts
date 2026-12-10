import { feita, registro } from './estado'
import type { Chapa, EstadoSalvo, Status } from './tipos'

export interface ItemDia { chapa: Chapa; status: Status }
export interface DiaHistorico { data: string; itens: ItemDia[] }

/**
 * Histórico por dia: as chapas terminadas (reparadas/trocadas e substituídas) agrupadas pela
 * data de conclusão, do dia mais recente para o mais antigo. Vem das datas já salvas em cada
 * chapa: uma chapa que volta a "pendente" sai do dia dela.
 */
export function historicoDiario(chapas: Chapa[], e: EstadoSalvo): DiaHistorico[] {
  const dias: Record<string, ItemDia[]> = {}
  for (const c of chapas) {
    const r = registro(e, c.id)
    if (feita(r.status) && r.data) (dias[r.data] ??= []).push({ chapa: c, status: r.status })
  }
  return Object.keys(dias).sort().reverse().map(data => ({ data, itens: dias[data] }))
}

/** CSV para planilha (Excel em português): separador ";" e campos entre aspas quando preciso. */
export function csv(linhas: (string | number)[][]): string {
  const campo = (v: string | number) => {
    const s = String(v)
    return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return linhas.map(l => l.map(campo).join(';')).join('\r\n')
}
