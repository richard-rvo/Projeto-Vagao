import { describe, expect, test } from 'vitest'
import { adicionarDesvio, definirData, definirObs, definirStatus, estadoVazio, hojeISO, registro, removerDesvio } from './estado'

const congelado = () => Object.freeze(estadoVazio())

describe('definirStatus', () => {
  test('concluir grava a data de hoje', () => {
    const e = definirStatus(congelado(), 'A', 'concluida', '2026-12-03')
    expect(registro(e, 'A')).toEqual({ status: 'concluida', data: '2026-12-03', obs: '' })
  })
  test('concluir de novo mantém a data original', () => {
    const e1 = definirStatus(congelado(), 'A', 'concluida', '2026-12-01')
    const e2 = definirStatus(e1, 'A', 'concluida', '2026-12-05')
    expect(registro(e2, 'A').data).toBe('2026-12-01')
  })
  test('desmarcar para pendente apaga a data', () => {
    const e1 = definirStatus(congelado(), 'A', 'concluida', '2026-12-01')
    const e2 = definirStatus(e1, 'A', 'pendente', '2026-12-05')
    expect(registro(e2, 'A')).toEqual({ status: 'pendente', data: null, obs: '' })
  })
  test('voltar para em andamento apaga a data', () => {
    const e1 = definirStatus(congelado(), 'A', 'concluida', '2026-12-01')
    const e2 = definirStatus(e1, 'A', 'em-andamento', '2026-12-05')
    expect(registro(e2, 'A')).toEqual({ status: 'em-andamento', data: null, obs: '' })
  })
  test('pendente com observação mantém a observação', () => {
    const e1 = definirObs(congelado(), 'A', 'trinca na borda')
    const e2 = definirStatus(definirStatus(e1, 'A', 'concluida', '2026-12-01'), 'A', 'pendente', '2026-12-02')
    expect(registro(e2, 'A')).toEqual({ status: 'pendente', data: null, obs: 'trinca na borda' })
  })
  test('não muta o estado original', () => {
    const e = congelado()
    definirStatus(e, 'A', 'concluida', '2026-12-01')
    expect(e.chapas).toEqual({})
  })
})

describe('definirData', () => {
  test('edita a data de uma chapa concluída', () => {
    const e = definirData(definirStatus(congelado(), 'A', 'concluida', '2026-12-01'), 'A', '2026-11-28')
    expect(registro(e, 'A').data).toBe('2026-11-28')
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

test('estadoVazio usa o carro QC-01 por padrão', () => {
  expect(estadoVazio()).toEqual({ versao: 2, carro: 'QC-01', chapas: {}, desvios: {}, ultimoBackup: null })
})

describe('substituída', () => {
  test('substituir grava a data de hoje', () => {
    const e = definirStatus(congelado(), 'A', 'substituida', '2026-12-10')
    expect(registro(e, 'A')).toEqual({ status: 'substituida', data: '2026-12-10', obs: '' })
  })
  test('trocar entre reparada e substituída mantém a data da conclusão', () => {
    const e1 = definirStatus(congelado(), 'A', 'concluida', '2026-12-01')
    expect(registro(definirStatus(e1, 'A', 'substituida', '2026-12-05'), 'A').data).toBe('2026-12-01')
  })
})

describe('desvios por bloco', () => {
  const d = (id: string, texto = 'Faltou parafuso M20') => ({ id, data: '2026-12-10', texto })
  test('adiciona na seção, em ordem, sem mutar', () => {
    const e0 = congelado()
    const e = adicionarDesvio(adicionarDesvio(e0, 'FUNDO-02', d('1')), 'FUNDO-02', d('2', 'Chapa empenada'))
    expect(e.desvios['FUNDO-02'].map(x => x.id)).toEqual(['1', '2'])
    expect(e0.desvios).toEqual({})
  })
  test('texto vazio ou data inválida não entram', () => {
    const e = congelado()
    expect(adicionarDesvio(e, 'X', d('1', '   '))).toBe(e)
    expect(adicionarDesvio(e, 'X', { id: '1', data: '2026-02-30', texto: 'a' })).toBe(e)
  })
  test('remover o último apaga a seção', () => {
    const e = removerDesvio(adicionarDesvio(congelado(), 'X', d('1')), 'X', '1')
    expect(e.desvios).toEqual({})
  })
})

describe('datas inválidas (ano de 5 dígitos, mês/dia impossíveis)', () => {
  test('dataValida aceita só datas reais AAAA-MM-DD', async () => {
    const { dataValida } = await import('./estado')
    expect(dataValida('2026-12-09')).toBe(true)
    expect(dataValida('2028-02-29')).toBe(true)
    expect(dataValida('20261-12-09')).toBe(false)
    expect(dataValida('2026-13-45')).toBe(false)
    expect(dataValida('2026-02-30')).toBe(false)
  })
  test('definirData ignora data inválida', () => {
    const e = definirStatus(congelado(), 'A', 'concluida', '2026-12-01')
    expect(definirData(e, 'A', '20261-12-09')).toBe(e)
  })
})
