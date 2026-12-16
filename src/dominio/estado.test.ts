import { describe, expect, test } from 'vitest'
import { comStatus, dataValida, hojeISO, registro } from './estado'
import type { RegistroChapa, Status } from './tipos'

const PENDENTE: RegistroChapa = Object.freeze({ status: 'pendente', data: null, obs: '' })
const passos = (...p: [Status, string][]) => p.reduce((r, [s, dia]) => comStatus(r, s, dia), PENDENTE)

describe('comStatus', () => {
  test('concluir grava a data de hoje', () => {
    expect(passos(['concluida', '2026-12-03'])).toEqual({ status: 'concluida', data: '2026-12-03', obs: '' })
  })
  test('concluir de novo (ou trocar por substituída) mantém a data original', () => {
    expect(passos(['concluida', '2026-12-01'], ['concluida', '2026-12-05']).data).toBe('2026-12-01')
    expect(passos(['concluida', '2026-12-01'], ['substituida', '2026-12-05']).data).toBe('2026-12-01')
  })
  test('voltar atrás apaga a data e mantém a observação', () => {
    const r = comStatus({ status: 'concluida', data: '2026-12-01', obs: 'trinca' }, 'em-andamento', '2026-12-05')
    expect(r).toEqual({ status: 'em-andamento', data: null, obs: 'trinca' })
  })
  test('chapa sem registro é pendente', () => {
    expect(registro({}, 'A')).toEqual(PENDENTE)
  })
})

describe('hojeISO', () => {
  test('usa a data local mesmo à noite (UTC-3)', () => {
    expect(hojeISO(new Date(2026, 11, 9, 22, 30))).toBe('2026-12-09')
  })
  test('preenche mês e dia com 2 dígitos', () => {
    expect(hojeISO(new Date(2026, 0, 5, 8))).toBe('2026-01-05')
  })
})

test('dataValida aceita só datas reais AAAA-MM-DD', () => {
  expect(dataValida('2026-12-09')).toBe(true)
  expect(dataValida('2028-02-29')).toBe(true)
  expect(dataValida('20261-12-09')).toBe(false)
  expect(dataValida('2026-13-45')).toBe(false)
  expect(dataValida('2026-02-30')).toBe(false)
})
