import { expect, test } from 'vitest'
import { pctBR } from './formatos'

test('percentual com uma casa e vírgula', () => {
  expect(pctBR(1, 212)).toBe('0,5%')
  expect(pctBR(65, 383)).toBe('17,0%')
  expect(pctBR(212, 212)).toBe('100,0%')
  expect(pctBR(0, 0)).toBe('—')
})
