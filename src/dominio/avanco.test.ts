import { expect, test } from 'vitest'
import { FASES, chapasDaFase, pacotes, plano } from '../dados/cronograma'
import { SEQUENCIA_FUNDO } from '../dados/sequencia'
import { montarAvanco, projetar, type Marcas } from './avanco'

/** O realizado de 07 a 11/12: 9 no dia 07, 14 no dia 09 e 9 no dia 10. */
const trintaEDuas: Marcas = Object.fromEntries(SEQUENCIA_FUNDO.flat().slice(0, 32).map((id, i) =>
  [id, { status: 'substituida', data: i < 9 ? '2026-12-07' : i < 23 ? '2026-12-09' : '2026-12-10', obs: '' }]))

const v01 = plano('vagao-01')
const v02 = plano('vagao-02')
const feita = (data: string | null) => ({ status: 'concluida', data, obs: '' }) as const

test('Vagão 01: 12 por dia útil a partir de 16/12', () => {
  const r = montarAvanco(v01, {}, {}, '2026-12-16')
  expect(r).toMatchObject({ total: 323, feitas: 0, previstoPct: 3.7, desvioChapas: -12, situacao: 'atrasado', inicio: '2026-12-16', fim: '2027-01-27' })
  expect(r.dias.map(d => d.previsto)).toEqual([...Array(26).fill(12), 11])
  expect(r.dias.at(-1)!.previstoPct).toBe(100)
})

test('Vagão 02 em operação: o histórico aparece sem previsto', () => {
  const r = montarAvanco(v02, trintaEDuas, {}, '2026-12-16')
  expect(r).toMatchObject({ total: 176, feitas: 32, realPct: 18.2, desvioChapas: 0, situacao: 'em operação' })
  expect(r.dias.every(d => d.previsto === null && d.previstoPct === null && d.desvio === null)).toBe(true)
  expect(r.dias.find(d => d.dia === '2026-12-07')).toMatchObject({ real: 9 })
  expect(r.dias.at(-1)).toMatchObject({ dia: '2026-12-16', real: 0 })
})

test('planejado do diário substitui a cota e o texto aparece', () => {
  const r = montarAvanco(v01, {}, { '2026-12-16': { planejado: 0, desvio: 'Chuva' } }, '2026-12-16')
  expect(r.previstoPct).toBe(0)
  expect(r.dias[0]).toMatchObject({ previsto: 0, texto: 'Chuva' })
})

test('chapa feita antes do início sai da meta', () => {
  const r = montarAvanco(v01, { [v01.ids[0]]: feita('2026-12-15') }, {}, '2026-12-16')
  expect(r.dias.reduce((n, d) => n + (d.previsto ?? 0), 0)).toBe(322)
})

test('concluída sem data conta hoje', () => {
  const r = montarAvanco(v01, { [v01.ids[0]]: feita(null) }, {}, '2026-12-16')
  expect(r.feitas).toBe(1)
  expect(r.dias.find(d => d.dia === '2026-12-16')!.real).toBe(1)
})

test('projeção do Vagão 01: pacotes em sequência a 12 por dia', () => {
  expect(projetar(pacotes('vagao-01'), v01, {}, '2026-12-16')).toEqual([
    { inicio: '2026-12-16', fim: '2027-01-11', antes: 23 },
    { inicio: '2027-01-11', fim: '2027-01-12', antes: 18 },
    { inicio: '2027-01-12', fim: '2027-01-20', antes: 21 },
    { inicio: '2027-01-20', fim: '2027-01-27', antes: 15 },
  ])
})

test('chapa de outro pacote feita antes da hora marca o início dele', () => {
  const comporta = chapasDaFase(FASES[2])[0].id
  const [, p2] = projetar(pacotes('vagao-01'), v01, { [comporta]: feita('2026-12-17') }, '2026-12-17')
  expect(p2.inicio).toBe('2026-12-17')
})

test('sem execução, a projeção anda com o dia de hoje', () => {
  const [p1] = projetar(pacotes('vagao-01'), v01, {}, '2026-12-21')
  expect(p1).toMatchObject({ inicio: '2026-12-21', antes: 18 })
})

test('vagão em operação: início real conhecido, sem fim', () => {
  expect(projetar(pacotes('vagao-02'), v02, trintaEDuas, '2026-12-16'))
    .toEqual([{ inicio: '2026-12-07', fim: null, antes: 7 }])
})
