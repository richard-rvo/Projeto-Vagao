import { feita, registro } from './estado'
import type { Chapa, EstadoSalvo } from './tipos'

/** Uma linha do plano diário: chapas planejadas no dia e a ocorrência anotada. */
export interface DiaPlano { dia: string; planejado: number; ocorrencia: string }

export interface PontoS {
  dia: string
  plan: number
  real: number
  /** % acumulado previsto */
  planPct: number
  /** % acumulado real; null em dia futuro */
  realPct: number | null
  ocorrencia: string
}

export interface Report {
  total: number
  feitas: number
  restantes: number
  realPct: number
  previstoPct: number
  previstoAcum: number
  /** real − previsto, em pontos percentuais */
  desvioPP: number
  /** real − previsto, em chapas */
  desvioChapas: number
  situacao: 'adiantado' | 'no prazo' | 'atrasado'
  /** chapas por dia útil decorrido do plano */
  media: number
  /** último dia em que o plano fecha o total */
  terminoPlano: string | null
  /** término pela média real (null sem produção) */
  tendencia: string | null
  /** chapas por dia útil necessárias para terminar no prazo do plano */
  ritmoNecessario: number | null
  serie: PontoS[]
}

const umDia = (iso: string, n: number) => {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10)
}
const fimDeSemana = (iso: string) => { const w = new Date(iso + 'T00:00:00Z').getUTCDay(); return w === 0 || w === 6 }

/** Soma `n` dias úteis (seg–sex) a uma data. */
export function somarDiasUteis(iso: string, n: number): string {
  let d = iso
  while (n > 0) { d = umDia(d, 1); if (!fimDeSemana(d)) n-- }
  return d
}

/** Dias úteis entre duas datas, contando a de início e excluindo a de fim. */
export function diasUteisEntre(de: string, ate: string): number {
  let n = 0
  for (let d = de; d < ate; d = umDia(d, 1)) if (!fimDeSemana(d)) n++
  return n
}

const pct1 = (n: number, total: number) => (total ? Math.round((n / total) * 1000) / 10 : 0)

export function montarReport(chapas: Chapa[], e: EstadoSalvo, plano: DiaPlano[], hoje: string): Report {
  const total = chapas.length
  const realDia: Record<string, number> = {}
  let feitas = 0
  for (const c of chapas) {
    const r = registro(e, c.id)
    if (!feita(r.status)) continue
    feitas++
    if (r.data) realDia[r.data] = (realDia[r.data] ?? 0) + 1
  }
  const planDia = Object.fromEntries(plano.map(l => [l.dia, l]))
  const dias = [...new Set([...Object.keys(planDia), ...Object.keys(realDia)])].sort()

  let pa = 0
  let ra = 0
  let terminoPlano: string | null = null
  const serie: PontoS[] = dias.map(dia => {
    const plan = planDia[dia]?.planejado ?? 0
    const real = realDia[dia] ?? 0
    pa += plan
    ra += real
    if (!terminoPlano && total && pa >= total) terminoPlano = dia
    return { dia, plan, real, planPct: pct1(Math.min(pa, total), total), realPct: dia <= hoje ? pct1(ra, total) : null, ocorrencia: planDia[dia]?.ocorrencia ?? '' }
  })
  if (!terminoPlano && plano.length) terminoPlano = plano[plano.length - 1].dia

  const previstoAcum = plano.filter(l => l.dia <= hoje).reduce((n, l) => n + l.planejado, 0)
  const realPct = pct1(feitas, total)
  const previstoPct = pct1(Math.min(previstoAcum, total), total)
  const desvioPP = Math.round((realPct - previstoPct) * 10) / 10
  const desvioChapas = feitas - Math.min(previstoAcum, total)

  // ritmo real: chapas por dia útil, do 1º dia do plano (ou da 1ª produção) até hoje
  const inicio = dias[0]
  const decorridos = inicio && inicio <= hoje ? diasUteisEntre(inicio, umDia(hoje, 1)) : 0
  const media = decorridos ? Math.round((feitas / decorridos) * 10) / 10 : 0
  const restantes = total - feitas
  const tendencia = restantes <= 0 ? hoje : media > 0 ? somarDiasUteis(hoje, Math.ceil(restantes / media)) : null
  const uteisAtePlano = terminoPlano && terminoPlano > hoje ? diasUteisEntre(umDia(hoje, 1), umDia(terminoPlano, 1)) : 0
  const ritmoNecessario = restantes > 0 && uteisAtePlano ? Math.ceil(restantes / uteisAtePlano) : null

  return {
    total, feitas, restantes, realPct, previstoPct, previstoAcum, desvioPP, desvioChapas,
    situacao: desvioChapas > 0 ? 'adiantado' : desvioChapas === 0 ? 'no prazo' : 'atrasado',
    media, terminoPlano, tendencia, ritmoNecessario, serie,
  }
}

/** Feriados fixos que não entram no plano (MM-DD): Natal e Ano Novo. */
export const FERIADOS = ['12-25', '01-01']
const diaUtil = (iso: string) => !fimDeSemana(iso) && !FERIADOS.includes(iso.slice(5))

/** Dias úteis de `inicio` a `fim` (inclusive), sem fins de semana e feriados. */
export function diasDoPlano(inicio: string, fim: string): string[] {
  const out: string[] = []
  for (let d = inicio; d <= fim; d = umDia(d, 1)) if (diaUtil(d)) out.push(d)
  return out
}

/**
 * Plano linear pela timeline: distribui `total` chapas pelos dias úteis entre início e término.
 * Sobra da divisão vai para os primeiros dias (ex.: 176 em 15 dias = 11 × 12 + 4 × 11).
 */
export function gerarPlano(inicio: string, fim: string, total: number): DiaPlano[] {
  const dias = diasDoPlano(inicio, fim)
  if (!dias.length || total <= 0) return []
  const base = Math.floor(total / dias.length)
  const sobra = total % dias.length
  return dias.map((dia, i) => ({ dia, planejado: base + (i < sobra ? 1 : 0), ocorrencia: '' }))
}
