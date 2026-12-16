import { expect, test } from 'vitest'
import { progresso, progressoPorSecao, rotuloStatus, statusDa } from './progresso'
import type { Chapa, Status } from './tipos'

const marcas = (m: Record<string, Status>) =>
  Object.fromEntries(Object.entries(m).map(([id, status]) => [id, { status, data: null, obs: '' }]))

const ch = (id: string, secaoId = 'S'): Chapa => ({ id, secaoId, subId: null, linha: 1, coluna: 1, modelo: 'P1' })

test('progresso conta concluídas e em andamento', () => {
  const e = marcas({ a: 'concluida', b: 'em-andamento' })
  expect(progresso([ch('a'), ch('b'), ch('c'), ch('d')], e)).toEqual({ concluidas: 1, substituidas: 0, emAndamento: 1, total: 4, pct: 25 })
})

test('progresso sem chapas é 0%', () => {
  expect(progresso([], {})).toEqual({ concluidas: 0, substituidas: 0, emAndamento: 0, total: 0, pct: 0 })
})

test('progressoPorSecao separa por seção', () => {
  const e = marcas({ a: 'concluida' })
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
  const e = marcas({ a: 'concluida', b: 'substituida' })
  expect(progresso([ch('a'), ch('b'), ch('c'), ch('d')], e)).toEqual({ concluidas: 2, substituidas: 1, emAndamento: 0, total: 4, pct: 50 })
})

test('só chapas de fundo (reparo) oferecem substituída', () => {
  expect(statusDa('reparo')).toContain('substituida')
  expect(statusDa('troca')).not.toContain('substituida')
})

