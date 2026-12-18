import { expect, test } from 'vitest'
import { chapasDoReport, pacotes, plano } from '../dados/cronograma'
import { montarAvanco } from '../dominio/avanco'
import { csv, linhasCsv } from './exportar'

test('csv escapa separador e aspas', () => {
  expect(csv([['a;b', 'x"y', 3]])).toBe('"a;b";"x""y";3')
})

test('csv não deixa texto da planilha virar fórmula no Excel', () => {
  expect(csv([['=1+1', '@x', -3]])).toBe("'=1+1;'@x;-3")
})

test('csv do report traz o diário com o desvio', () => {
  const a = montarAvanco(plano('vagao-01'), pacotes('vagao-01'), {}, { '2026-12-16': { planejado: null, desvio: 'Chuva' } }, '2026-12-16')
  const l = linhasCsv('Vagão 02', a, chapasDoReport('vagao-02'), {})
  expect(l).toContainEqual(['Dia', 'Previsto', 'Real', 'Desvio', 'Desvios'])
  expect(l).toContainEqual(['16/12/2026', '', 0, '', 'Chuva'])
})
