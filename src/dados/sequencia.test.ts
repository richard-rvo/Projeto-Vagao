import { expect, test } from 'vitest'
import { SEQUENCIA_FUNDO } from './sequencia'

test('sequência do fundo: 20 colunas, 176 chapas, calotas com 7', () => {
  expect(SEQUENCIA_FUNDO).toHaveLength(20)
  expect(SEQUENCIA_FUNDO.flat()).toHaveLength(176)
  expect(new Set(SEQUENCIA_FUNDO.flat()).size).toBe(176)
  expect(SEQUENCIA_FUNDO.map(c => c.length).filter(n => n === 7)).toHaveLength(2)
  expect(SEQUENCIA_FUNDO[0][0]).toBe('FUNDO-01-L1-C01')
  expect(SEQUENCIA_FUNDO[19][0]).toBe('FUNDO-03-L1-C06')
})
