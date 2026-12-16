import { feita } from './estado'
import type { RegistroChapa } from './tipos'

export type Marcas = Record<string, RegistroChapa>
/** O que a planilha guarda por dia: previsto ajustado à mão (ou null) e o texto dos desvios. */
export interface LinhaDiario { planejado: number | null; desvio: string }
/** Trecho do cronograma: as chapas a fazer entre duas datas. */
export interface Periodo { inicio: string; fim: string; ids: string[] }

export interface LinhaDia {
  dia: string
  previsto: number | null
  real: number | null
  desvio: number | null
  texto: string
  /** % acumulado */
  previstoPct: number
  realPct: number | null
}

export interface Avanco {
  total: number
  feitas: number
  realPct: number
  previstoPct: number
  desvioChapas: number
  situacao: 'a iniciar' | 'adiantado' | 'no prazo' | 'atrasado'
  inicio: string
  fim: string
  dias: LinhaDia[]
}

/** Feriados fora do plano (MM-DD). */
const FERIADOS = ['12-24', '12-25', '12-31', '01-01']

const somarDia = (iso: string) => {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, d + 1)).toISOString().slice(0, 10)
}
const diaUtil = (iso: string) => {
  const semana = new Date(iso + 'T00:00:00Z').getUTCDay()
  return semana !== 0 && semana !== 6 && !FERIADOS.includes(iso.slice(5))
}

/** Dias úteis de `inicio` a `fim`, inclusive. */
export function diasUteis(inicio: string, fim: string): string[] {
  const out: string[] = []
  for (let d = inicio; d <= fim; d = somarDia(d)) if (diaUtil(d)) out.push(d)
  return out
}

const pct = (n: number, total: number) => (total ? Math.round((n / total) * 1000) / 10 : 0)
const somar = (mapa: Record<string, number>, ate: string) =>
  Object.entries(mapa).reduce((n, [dia, v]) => (dia <= ate ? n + v : n), 0)

/**
 * Previsto × real. O previsto sai do cronograma: cada período divide as suas chapas pelos dias
 * úteis (a sobra nos primeiros). Chapas concluídas antes do início são a partida, e o previsto
 * não muda conforme o real avança. Concluída sem data conta como feita hoje.
 */
export function montarAvanco(periodos: Periodo[], marcas: Marcas, diario: Record<string, LinhaDiario>, hoje: string): Avanco {
  const ids = [...new Set(periodos.flatMap(p => p.ids))]
  const total = ids.length
  const inicio = periodos[0]?.inicio ?? hoje
  const fim = periodos.at(-1)?.fim ?? hoje

  const realDia: Record<string, number> = {}
  const partida = new Set<string>()
  let feitas = 0
  for (const id of ids) {
    const r = marcas[id]
    if (!r || !feita(r.status)) continue
    const dia = r.data ?? hoje
    realDia[dia] = (realDia[dia] ?? 0) + 1
    feitas++
    if (r.data && r.data < inicio) partida.add(id)
  }

  const cota: Record<string, number> = {}
  for (const p of periodos) {
    const dias = diasUteis(p.inicio, p.fim)
    const n = p.ids.filter(id => !partida.has(id)).length
    dias.forEach((dia, i) => { cota[dia] = (cota[dia] ?? 0) + Math.floor(n / dias.length) + (i < n % dias.length ? 1 : 0) })
  }
  for (const [dia, l] of Object.entries(diario)) if (l.planejado !== null && dia >= inicio) cota[dia] = l.planejado

  const previstoAte = (dia: string) => Math.min(total, dia < inicio ? somar(realDia, dia) : partida.size + somar(cota, dia))

  const dias = [...new Set([...Object.keys(cota), ...Object.keys(realDia), ...Object.keys(diario)])].sort()
  const linhas: LinhaDia[] = dias.map(dia => {
    const previsto = dia < inicio ? null : cota[dia] ?? 0
    const real = dia > hoje ? null : realDia[dia] ?? 0
    return {
      dia, previsto, real,
      desvio: previsto === null || real === null ? null : real - previsto,
      texto: diario[dia]?.desvio ?? '',
      previstoPct: pct(previstoAte(dia), total),
      realPct: dia > hoje ? null : pct(somar(realDia, dia), total),
    }
  })

  const previsto = hoje < inicio ? partida.size : previstoAte(hoje)
  const desvioChapas = feitas - previsto
  return {
    total, feitas, desvioChapas, inicio, fim, dias: linhas,
    realPct: pct(feitas, total),
    previstoPct: pct(previsto, total),
    situacao: hoje < inicio && !desvioChapas ? 'a iniciar' : desvioChapas > 0 ? 'adiantado' : desvioChapas < 0 ? 'atrasado' : 'no prazo',
  }
}
