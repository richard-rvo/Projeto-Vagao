import type { LinhaDiario, Marcas } from './avanco'
import { dataValida } from './estado'
import type { Status } from './tipos'

/** Tudo o que se grava: marcações e diário, por vagão. */
export interface Dados {
  chapas: Record<string, Marcas>
  diario: Record<string, Record<string, LinhaDiario>>
}

/** Uma alteração, no formato de uma linha da planilha. */
export type Op =
  | { aba: 'Chapas'; vagao: string; chapa: string; status: Status; data: string | null; obs: string }
  | { aba: 'Diario'; vagao: string; dia: string; planejado: number | null; desvio: string }

export const DADOS_VAZIOS: Dados = { chapas: {}, diario: {} }

export function aplicar(d: Dados, ops: Op[]): Dados {
  const chapas = { ...d.chapas }
  const diario = { ...d.diario }
  for (const op of ops) {
    if (op.aba === 'Chapas') chapas[op.vagao] = { ...chapas[op.vagao], [op.chapa]: { status: op.status, data: op.data, obs: op.obs } }
    else diario[op.vagao] = { ...diario[op.vagao], [op.dia]: { planejado: op.planejado, desvio: op.desvio } }
  }
  return { chapas, diario }
}

const chave = (op: Op) => `${op.aba}|${op.vagao}|${op.aba === 'Chapas' ? op.chapa : op.dia}`

/** A fila guarda só a última versão de cada linha. */
export const enfileirar = (fila: Op[], op: Op): Op[] => [...fila.filter(o => chave(o) !== chave(op)), op]

/** Tira da fila só o que foi enviado igual: o que mudou durante o envio continua pendente. */
export function semEnviadas(fila: Op[], enviadas: Op[]): Op[] {
  const foi = new Set(enviadas.map(o => JSON.stringify(o)))
  return fila.filter(o => !foi.has(JSON.stringify(o)))
}

const STATUS: Record<string, Status> = {
  pendente: 'pendente', 'em-andamento': 'em-andamento', 'em andamento': 'em-andamento',
  concluida: 'concluida', substituida: 'substituida',
}
const texto = (v: unknown) => String(v ?? '').trim()
// limites do script (planilha/Code.gs): acima disso ele recusa o envio inteiro
const longo = (v: unknown) => texto(v).slice(0, 500)
const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')

/** AAAA-MM-DD ou dd/mm/aaaa (digitado na planilha); inválida = null. */
function dia(v: unknown): string | null {
  const br = texto(v).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  const iso = br ? `${br[3]}-${br[2].padStart(2, '0')}-${br[1].padStart(2, '0')}` : texto(v)
  return dataValida(iso) ? iso : null
}

/** Lê a resposta da planilha. Linhas que não dá para entender são ignoradas. */
export function lerRemoto(bruto: unknown): Dados {
  const r = bruto as { chapas?: unknown; diario?: unknown } | null
  if (!r || !Array.isArray(r.chapas) || !Array.isArray(r.diario)) throw new Error('Resposta inesperada da planilha.')
  const ops: Op[] = []
  for (const l of r.chapas as Record<string, unknown>[]) {
    const vagao = texto(l.vagao).toLowerCase()
    const chapa = texto(l.chapa).toUpperCase()
    const status = STATUS[semAcento(texto(l.status).toLowerCase())]
    if (/^vagao-0[12]$/.test(vagao) && chapa && status) ops.push({ aba: 'Chapas', vagao, chapa, status, data: dia(l.data), obs: longo(l.obs) })
  }
  for (const l of r.diario as Record<string, unknown>[]) {
    const vagao = texto(l.vagao).toLowerCase()
    const d = dia(l.dia)
    const n = texto(l.planejado) === '' ? NaN : Number(l.planejado)
    if (/^vagao-0[12]$/.test(vagao) && d)
      ops.push({ aba: 'Diario', vagao, dia: d, planejado: Number.isInteger(n) && n >= 0 && n <= 1000 ? n : null, desvio: longo(l.desvio) })
  }
  return aplicar(DADOS_VAZIOS, ops)
}

/** Mesmas chapas, em outra data (status e observação ficam). */
export const opsDeData = (vagao: string, marcas: Marcas, chapas: string[], data: string): Op[] =>
  chapas.map(chapa => ({ aba: 'Chapas', vagao, chapa, status: marcas[chapa].status, data, obs: marcas[chapa].obs }))

/** Marcações que só existem neste navegador (versão anterior do app). */
export function migracao(antigos: Record<string, Marcas>, remoto: Dados): Op[] {
  return Object.entries(antigos).flatMap(([vagao, marcas]) =>
    Object.entries(marcas)
      .filter(([chapa]) => !remoto.chapas[vagao]?.[chapa])
      .map(([chapa, r]): Op => ({ aba: 'Chapas', vagao, chapa, status: r.status, data: r.data, obs: r.obs })))
}

/** JSON guardado no navegador; ausente ou corrompido = `padrao`. */
export function lerJson<T>(salvo: string | null, padrao: T): T {
  if (salvo === null) return padrao
  try { return JSON.parse(salvo) as T } catch { return padrao }
}
