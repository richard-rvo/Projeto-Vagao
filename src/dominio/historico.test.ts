import { expect, test } from 'vitest'
import { definirStatus, estadoVazio } from './estado'
import { csv, historicoDiario } from './historico'
import type { Chapa } from './tipos'

const ch = (id: string): Chapa => ({ id, secaoId: 'S', subId: null, linha: 1, coluna: 1, modelo: 'P1' })

test('agrupa as chapas terminadas por dia, do mais recente para o mais antigo', () => {
  let e = definirStatus(estadoVazio(), 'a', 'substituida', '2026-12-01')
  e = definirStatus(e, 'b', 'concluida', '2026-12-03')
  e = definirStatus(e, 'c', 'substituida', '2026-12-01')
  e = definirStatus(e, 'd', 'em-andamento', '2026-12-02') // não terminada: fora
  const h = historicoDiario([ch('a'), ch('b'), ch('c'), ch('d'), ch('e')], e)
  expect(h.map(d => d.data)).toEqual(['2026-12-03', '2026-12-01'])
  expect(h[1].itens.map(i => [i.chapa.id, i.status])).toEqual([['a', 'substituida'], ['c', 'substituida']])
  expect(h[0].itens.map(i => i.status)).toEqual(['concluida'])
})

test('chapa que volta a pendente sai do histórico', () => {
  let e = definirStatus(estadoVazio(), 'a', 'substituida', '2026-12-01')
  e = definirStatus(e, 'a', 'pendente', '2026-12-02')
  expect(historicoDiario([ch('a')], e)).toEqual([])
})

test('csv usa ";" e protege campos com ponto e vírgula, aspas e quebra de linha', () => {
  expect(csv([['Data', 'Chapa'], ['01/12/2026', 'FUNDO-01-L1-C01']])).toBe('Data;Chapa\r\n01/12/2026;FUNDO-01-L1-C01')
  expect(csv([['a;b', 'diz "oi"', 'linha\n2', 3]])).toBe('"a;b";"diz ""oi""";"linha\n2";3')
})
