import { expect, test } from 'vitest'
import { VAGAO_POR_ID } from './vagoes'

test('Vagão 01 é o carro completo; o 02 só acompanha o fundo', () => {
  expect(VAGAO_POR_ID['vagao-01'].chapas).toHaveLength(383)
  expect(VAGAO_POR_ID['vagao-02'].chapas).toHaveLength(212)
  expect(VAGAO_POR_ID['vagao-02'].secoes.map(s => s.id)).toEqual(['FUNDO-01', 'FUNDO-02', 'FUNDO-03'])
})
