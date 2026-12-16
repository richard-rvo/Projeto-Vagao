import { expect, test } from 'vitest'
import { diasUteis } from '../dominio/avanco'
import { FASES, MARCOS, chapasDaFase, chapasDoReport, faixa } from './cronograma'

test('dias úteis e chapas por fase', () => {
  expect(FASES.map(f => diasUteis(f.inicio, f.fim).length)).toEqual([15, 15, 2, 2, 2])
  expect(FASES.map(f => chapasDaFase(f).length)).toEqual([176, 176, 12, 71, 64])
  expect(chapasDoReport('vagao-01')).toHaveLength(323)
  expect(chapasDoReport('vagao-02')).toHaveLength(176)
})

test('faixa na linha do tempo', () => {
  expect(faixa('2026-12-14', '2027-01-07')).toEqual({ esquerda: 0, largura: (25 / 56) * 100 })
  expect(faixa('2027-01-08', '2027-01-28').esquerda).toBeCloseTo((25 / 56) * 100)
})

test('marcos de longo prazo dos dois vagões', () => {
  expect(MARCOS['vagao-01'].map(m => m.mes)).toEqual(['DEZ 26', 'JAN 27', 'FEV 27', 'FEV 27', 'MAR 27', 'NOV 27', 'DEZ 27', 'JAN 28', 'FEV 28'])
  expect(MARCOS['vagao-02'].map(m => m.mes)).toEqual(['DEZ 26', 'FEV 27', 'MAR 27', 'AGO 27', 'SET 27'])
})
