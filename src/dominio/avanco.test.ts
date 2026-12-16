import { expect, test } from 'vitest'
import { periodos } from '../dados/cronograma'
import { SEQUENCIA_FUNDO } from '../dados/sequencia'
import { montarAvanco, type Marcas } from './avanco'

/** O realizado de 07 a 11/12: 9 no dia 07, 14 no dia 09 e 9 no dia 10. */
const trintaEDuas: Marcas = Object.fromEntries(SEQUENCIA_FUNDO.flat().slice(0, 32).map((id, i) =>
  [id, { status: 'substituida', data: i < 9 ? '2026-12-07' : i < 23 ? '2026-12-09' : '2026-12-10', obs: '' }]))

const v02 = periodos('vagao-02')

test('P0 parte de 32: 144 em 15 dias', () => {
  const r = montarAvanco(v02, trintaEDuas, {}, '2026-12-16')
  expect(r).toMatchObject({ total: 176, feitas: 32, realPct: 18.2, previstoPct: 35.2, desvioChapas: -30, situacao: 'atrasado' })
  expect(r.dias.filter(d => d.previsto !== null).map(d => d.previsto)).toEqual([...Array(9).fill(10), ...Array(6).fill(9)])
  expect(r.dias.find(d => d.dia === '2026-12-07')).toMatchObject({ previsto: null, real: 9, desvio: null })
  expect(r.dias.find(d => d.dia === '2026-12-17')).toMatchObject({ real: null, desvio: null, realPct: null })
  expect(r.dias.at(-1)!.previstoPct).toBe(100)
})

test('planejado do diário substitui a cota e o texto aparece', () => {
  const r = montarAvanco(v02, trintaEDuas, { '2026-12-15': { planejado: 0, desvio: 'Chuva' } }, '2026-12-16')
  expect(r.previstoPct).toBe(29.5)
  expect(r.dias.find(d => d.dia === '2026-12-15')).toMatchObject({ previsto: 0, texto: 'Chuva' })
})

test('antes do início: a iniciar', () => {
  expect(montarAvanco(periodos('vagao-01'), {}, {}, '2026-12-16'))
    .toMatchObject({ situacao: 'a iniciar', previstoPct: 0, desvioChapas: 0, total: 323 })
})

test('concluída sem data conta hoje', () => {
  const id = v02[0].ids.at(-1)!
  const r = montarAvanco(v02, { [id]: { status: 'concluida', data: null, obs: '' } }, {}, '2026-12-16')
  expect(r.feitas).toBe(1)
  expect(r.dias.find(d => d.dia === '2026-12-16')!.real).toBe(1)
})
