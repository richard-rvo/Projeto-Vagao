import { expect, test } from 'vitest'
import { definirStatus, estadoVazio } from './estado'
import { progresso, progressoPorSecao, rotuloStatus } from './progresso'
import type { Chapa } from './tipos'

const ch = (id: string, secaoId = 'S'): Chapa => ({ id, secaoId, subId: null, linha: 1, coluna: 1, modelo: 'P1' })

test('progresso conta concluídas e em andamento', () => {
  let e = definirStatus(estadoVazio(), 'a', 'concluida', '2026-12-01')
  e = definirStatus(e, 'b', 'em-andamento', '2026-12-01')
  expect(progresso([ch('a'), ch('b'), ch('c'), ch('d')], e)).toEqual({ concluidas: 1, emAndamento: 1, total: 4, pct: 25 })
})

test('progresso sem chapas é 0%', () => {
  expect(progresso([], estadoVazio())).toEqual({ concluidas: 0, emAndamento: 0, total: 0, pct: 0 })
})

test('progressoPorSecao separa por seção', () => {
  const e = definirStatus(estadoVazio(), 'a', 'concluida', '2026-12-01')
  const r = progressoPorSecao([ch('a', 'X'), ch('b', 'X'), ch('c', 'Y')], e)
  expect(r.X).toEqual({ concluidas: 1, emAndamento: 0, total: 2, pct: 50 })
  expect(r.Y).toEqual({ concluidas: 0, emAndamento: 0, total: 1, pct: 0 })
})

test('rótulos seguem a ação da seção', () => {
  expect(rotuloStatus('concluida', 'reparo')).toBe('Reparada')
  expect(rotuloStatus('concluida', 'troca')).toBe('Trocada')
  expect(rotuloStatus('em-andamento', 'troca')).toBe('Em andamento')
  expect(rotuloStatus('pendente', 'reparo')).toBe('Pendente')
})
