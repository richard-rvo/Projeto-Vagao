import { expect, test } from 'vitest'
import { definirStatus, estadoVazio } from './estado'
import { evolucao, progresso, progressoPorSecao, rotuloStatus, statusDa } from './progresso'
import type { Chapa } from './tipos'

const ch = (id: string, secaoId = 'S'): Chapa => ({ id, secaoId, subId: null, linha: 1, coluna: 1, modelo: 'P1' })

test('progresso conta concluídas e em andamento', () => {
  let e = definirStatus(estadoVazio(), 'a', 'concluida', '2026-12-01')
  e = definirStatus(e, 'b', 'em-andamento', '2026-12-01')
  expect(progresso([ch('a'), ch('b'), ch('c'), ch('d')], e)).toEqual({ concluidas: 1, substituidas: 0, emAndamento: 1, total: 4, pct: 25 })
})

test('progresso sem chapas é 0%', () => {
  expect(progresso([], estadoVazio())).toEqual({ concluidas: 0, substituidas: 0, emAndamento: 0, total: 0, pct: 0 })
})

test('progressoPorSecao separa por seção', () => {
  const e = definirStatus(estadoVazio(), 'a', 'concluida', '2026-12-01')
  const r = progressoPorSecao([ch('a', 'X'), ch('b', 'X'), ch('c', 'Y')], e)
  expect(r.X).toEqual({ concluidas: 1, substituidas: 0, emAndamento: 0, total: 2, pct: 50 })
  expect(r.Y).toEqual({ concluidas: 0, substituidas: 0, emAndamento: 0, total: 1, pct: 0 })
})

test('rótulos seguem a ação da seção', () => {
  expect(rotuloStatus('concluida', 'reparo')).toBe('Reparada')
  expect(rotuloStatus('concluida', 'troca')).toBe('Trocada')
  expect(rotuloStatus('em-andamento', 'troca')).toBe('Em andamento')
  expect(rotuloStatus('pendente', 'reparo')).toBe('Pendente')
  expect(rotuloStatus('substituida', 'reparo')).toBe('Substituída')
})

test('substituídas contam como concluídas e aparecem à parte', () => {
  let e = definirStatus(estadoVazio(), 'a', 'concluida', '2026-12-01')
  e = definirStatus(e, 'b', 'substituida', '2026-12-01')
  expect(progresso([ch('a'), ch('b'), ch('c'), ch('d')], e)).toEqual({ concluidas: 2, substituidas: 1, emAndamento: 0, total: 4, pct: 50 })
})

test('só chapas de fundo (reparo) oferecem substituída', () => {
  expect(statusDa('reparo')).toContain('substituida')
  expect(statusDa('troca')).not.toContain('substituida')
})

test('evolução acumula por data de conclusão, em ordem', () => {
  let e = definirStatus(estadoVazio(), 'a', 'concluida', '2026-12-03')
  e = definirStatus(e, 'b', 'substituida', '2026-12-01')
  e = definirStatus(e, 'c', 'concluida', '2026-12-03')
  e = definirStatus(e, 'd', 'em-andamento', '2026-12-02')
  expect(evolucao([ch('a'), ch('b'), ch('c'), ch('d')], e)).toEqual([
    { data: '2026-12-01', noDia: 1, acumulado: 1 },
    { data: '2026-12-03', noDia: 2, acumulado: 3 },
  ])
})
