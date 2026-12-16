import { expect, test } from 'vitest'
import { diasUteis } from '../dominio/avanco'
import { FASES, MARCOS, chapasDaFase, chapasDoReport, faixa, plano } from './cronograma'

test('dias úteis e chapas por fase', () => {
  expect(FASES.map(f => diasUteis(f.inicio, f.fim).length)).toEqual([15, 15, 2, 2, 2])
  expect(FASES.map(f => chapasDaFase(f).length)).toEqual([176, 176, 12, 71, 64])
  expect(chapasDoReport('vagao-01')).toHaveLength(323)
  expect(chapasDoReport('vagao-02')).toHaveLength(176)
})

test('faixa na linha do tempo', () => {
  expect(faixa('2026-12-07', '2026-12-13')).toEqual({ esquerda: 0, largura: (7 / 63) * 100 })
  expect(faixa('2027-01-08', '2027-01-28').esquerda).toBeCloseTo((32 / 63) * 100)
  // o que passa das bordas do quadro é cortado
  expect(faixa('2026-12-01', '2027-03-01')).toEqual({ esquerda: 0, largura: 100 })
})

test('marcos de longo prazo dos dois vagões', () => {
  expect(MARCOS['vagao-01'].map(m => m.mes)).toEqual(['DEZ 26', 'JAN 27', 'FEV 27', 'FEV 27', 'MAR 27', 'NOV 27', 'DEZ 27', 'JAN 28', 'FEV 28'])
  expect(MARCOS['vagao-02'].map(m => m.mes)).toEqual(['DEZ 26', 'FEV 27', 'MAR 27', 'AGO 27', 'SET 27'])
})

test('dias de reparo: só o Vagão 01, a partir de 16/12, sem fim de semana e feriado', () => {
  expect(plano('vagao-01').dias.slice(0, 7)).toEqual(['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-28'])
  expect(plano('vagao-02').dias).toEqual([])
  expect(plano('vagao-02').meta).toBe(12)
})
