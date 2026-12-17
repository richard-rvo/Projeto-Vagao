import { expect, test } from 'vitest'
import { FASES, chapasDaFase, pacotes, plano } from '../dados/cronograma'
import { SEQUENCIA_FUNDO } from '../dados/sequencia'
import { diaUtilAnterior, diasUteis, folgaPublicada, linhaPublicada, montarAvanco, projetar, type Marcas, type Plano } from './avanco'

/** O realizado de 07 a 11/12: 9 no dia 07, 14 no dia 09 e 9 no dia 10. */
const trintaEDuas: Marcas = Object.fromEntries(SEQUENCIA_FUNDO.flat().slice(0, 32).map((id, i) =>
  [id, { status: 'substituida', data: i < 9 ? '2026-12-07' : i < 23 ? '2026-12-09' : '2026-12-10', obs: '' }]))
const feita = (data: string | null) => ({ status: 'concluida', data, obs: '' }) as const

/** Vagão 01 inteiro a 12 por dia a partir de 16/12, sem interrupção. */
const v01 = plano('vagao-01')
const corrido: Plano = { ...v01, dias: diasUteis('2026-12-16', '2028-12-31') }
const v02 = plano('vagao-02')

test('a meta enche os dias úteis até acabarem as chapas', () => {
  const r = montarAvanco(corrido, {}, {}, '2026-12-16')
  expect(r).toMatchObject({ total: 323, feitas: 0, previstoPct: 3.7, desvioChapas: -12, situacao: 'atrasado', inicio: '2026-12-16', fim: '2027-01-27' })
  expect(r.dias.map(d => d.previsto)).toEqual([...Array(26).fill(12), 11])
  expect(r.dias.at(-1)!.previstoPct).toBe(100)
})

test('Vagão 02 volta em 17/12: 144 em 12 dias e o histórico sem previsto', () => {
  const r = montarAvanco(v02, trintaEDuas, {}, '2026-12-17')
  expect(r).toMatchObject({ total: 176, feitas: 32, realPct: 18.2, desvioChapas: -12, situacao: 'atrasado', inicio: '2026-12-17', fim: '2027-01-07' })
  expect(r.dias.filter(d => d.previsto !== null)).toHaveLength(12)
  expect(r.dias.find(d => d.dia === '2026-12-07')).toMatchObject({ previsto: null, real: 9, desvio: null })
  expect(r.dias.at(-1)!.previstoPct).toBe(100)
})

test('Vagão 01 parado depois de 16/12: fez 16 contra 12 e fica adiantado', () => {
  const marcas = Object.fromEntries(v01.ids.slice(0, 16).map(id => [id, feita('2026-12-16')]))
  const r = montarAvanco(v01, marcas, {}, '2026-12-17')
  expect(r).toMatchObject({ feitas: 16, desvioChapas: 4, situacao: 'adiantado', fim: '2026-12-16' })
  expect(r.dias.find(d => d.dia === '2026-12-16')).toMatchObject({ previsto: 12, real: 16, desvio: 4 })
})

test('planejado do diário substitui a cota e o texto aparece', () => {
  const r = montarAvanco(corrido, {}, { '2026-12-16': { planejado: 0, desvio: 'Chuva' } }, '2026-12-16')
  expect(r.previstoPct).toBe(0)
  expect(r.dias[0]).toMatchObject({ previsto: 0, texto: 'Chuva' })
})

test('planejado de um dia fora do reparo (ou passado) entra no previsto e o resto se reorganiza', () => {
  const r = montarAvanco(v02, trintaEDuas, { '2026-12-16': { planejado: 12, desvio: '' } }, '2026-12-17')
  const previsto = r.dias.map(d => d.previsto ?? 0)
  expect(r.dias.find(d => d.dia === '2026-12-16')!.previsto).toBe(12)
  expect(previsto.reduce((a, b) => a + b, 0)).toBe(144)
  expect(r.fim).toBe('2027-01-06')
  expect(r.dias.at(-1)!.previstoPct).toBe(100)
})

test('chapa feita antes do início sai da meta', () => {
  const r = montarAvanco(corrido, { [v01.ids[0]]: feita('2026-12-15') }, {}, '2026-12-16')
  expect(r.dias.reduce((n, d) => n + (d.previsto ?? 0), 0)).toBe(322)
})

test('concluída sem data conta hoje', () => {
  const r = montarAvanco(corrido, { [v01.ids[0]]: feita(null) }, {}, '2026-12-16')
  expect(r.feitas).toBe(1)
  expect(r.dias.find(d => d.dia === '2026-12-16')!.real).toBe(1)
})

test('projeção: pacotes em sequência a 12 por dia, da linha de base ao realizado', () => {
  const p = (inicio: string, fim: string, antes: number) => ({ inicio, realAte: null, projDe: inicio, fim, antes })
  expect(projetar(pacotes('vagao-01'), corrido, {}, '2026-12-16')).toEqual([
    p('2026-12-16', '2027-01-11', 23), p('2027-01-11', '2027-01-12', 18), p('2027-01-12', '2027-01-20', 21), p('2027-01-20', '2027-01-27', 15),
  ])
})

test('Vagão 02: realizado de 07 a 10/12 e projeção a partir de hoje até o fim publicado', () => {
  expect(projetar(pacotes('vagao-02'), v02, trintaEDuas, '2026-12-17'))
    .toEqual([{ inicio: '2026-12-07', realAte: '2026-12-10', projDe: '2026-12-17', fim: '2027-01-07', antes: 7 }])
})

test('Vagão 01 parado: só o realizado, sem projeção', () => {
  const marcas = Object.fromEntries(v01.ids.slice(0, 16).map(id => [id, feita('2026-12-16')]))
  expect(projetar(pacotes('vagao-01'), v01, marcas, '2026-12-17')[0])
    .toEqual({ inicio: '2026-12-16', realAte: '2026-12-16', projDe: null, fim: null, antes: 23 })
})

test('chapa de outro pacote feita antes da hora marca o início dele', () => {
  const comporta = chapasDaFase(FASES[2])[0].id
  const [, p2] = projetar(pacotes('vagao-01'), corrido, { [comporta]: feita('2026-12-17') }, '2026-12-17')
  expect(p2.inicio).toBe('2026-12-17')
})

test('dia útil anterior pula fim de semana e feriado', () => {
  expect(diaUtilAnterior('2026-12-17')).toBe('2026-12-16')
  expect(diaUtilAnterior('2026-12-14')).toBe('2026-12-11')
  expect(diaUtilAnterior('2026-12-28')).toBe('2026-12-23')
})

test('linha publicada: cada pacote reparte as chapas nos dias úteis dele e fecha no total', () => {
  const base = linhaPublicada(pacotes('vagao-01'))
  expect(base[0]).toEqual({ dia: '2027-01-07', chapas: 0 })
  expect(base.find(p => p.dia === '2027-01-08')!.chapas).toBeGreaterThan(0)
  expect(base.at(-1)).toEqual({ dia: '2027-02-05', chapas: v01.ids.length })
})

test('folga: o real de hoje só estava previsto para o dia em que o publicado chega nele', () => {
  const base = linhaPublicada(pacotes('vagao-01'))
  const dia = base.find(p => p.chapas >= 16)!.dia
  expect(folgaPublicada(base, 16, '2026-12-17')).toEqual({ dias: Math.round((Date.parse(dia) - Date.parse('2026-12-17')) / 86_400_000), dia })
  expect(folgaPublicada(base, 16, '2026-12-17')!.dias).toBeGreaterThan(20)
  expect(folgaPublicada(base, 0, '2026-12-17')).toBeNull()
  expect(folgaPublicada(base, 16, '2027-02-20')!.dias).toBeLessThan(0)
})
