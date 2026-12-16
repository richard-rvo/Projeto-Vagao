import { expect, test } from 'vitest'
import { pctBR, sinal } from './formatos'

test('percentual com uma casa e vírgula', () => {
  expect(pctBR(0.5)).toBe('0,5%')
  expect(pctBR(17)).toBe('17,0%')
})

test('desvio com sinal', () => {
  expect([sinal(3), sinal(-30), sinal(0)]).toEqual(['+3', '−30', '0'])
})
