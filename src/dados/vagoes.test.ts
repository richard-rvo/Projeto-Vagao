import { expect, test } from 'vitest'
import { listarChapas } from '../dominio/chapas'
import { estadoVazio } from '../dominio/estado'
import { SECOES } from './secoes'
import { VAGAO_POR_ID, comSecao, descreverEscopo, idsLigados, vagaoAberto } from './vagoes'

const v2 = VAGAO_POR_ID['vagao-02']

test('sem configuração salva, cada vagão usa o padrão dele', () => {
  expect(idsLigados(v2, estadoVazio('QC-02'))).toEqual(['FUNDO-01', 'FUNDO-02', 'FUNDO-03'])
  expect(idsLigados(VAGAO_POR_ID['vagao-01'])).toHaveLength(SECOES.length)
})

test('ligar e desligar seções mantém a ordem do modelo e nunca esvazia o vagão', () => {
  let e = comSecao(v2, estadoVazio('QC-02'), 'LADO-DIR', true)
  e = comSecao(v2, e, 'LADO-ESQ', true)
  expect(e.secoes).toEqual(['LADO-ESQ', 'LADO-DIR', 'FUNDO-01', 'FUNDO-02', 'FUNDO-03'])
  for (const id of ['LADO-ESQ', 'LADO-DIR', 'FUNDO-01', 'FUNDO-02']) e = comSecao(v2, e, id, false)
  expect(e.secoes).toEqual(['FUNDO-03'])
  expect(comSecao(v2, e, 'FUNDO-03', false)).toBe(e) // a última fica
  expect(comSecao(v2, e, 'NAO-EXISTE', true)).toBe(e)
})

test('seções desconhecidas salvas são ignoradas (e, sem nenhuma válida, vale o padrão)', () => {
  expect(idsLigados(v2, { secoes: ['XYZ', 'LADO-DIR'] })).toEqual(['LADO-DIR'])
  expect(idsLigados(v2, { secoes: ['XYZ'] })).toEqual(['FUNDO-01', 'FUNDO-02', 'FUNDO-03'])
})

test('resumo das seções ligadas', () => {
  const por = (...ids: string[]) => SECOES.filter(s => ids.includes(s.id))
  expect(descreverEscopo(SECOES)).toBe('Todas as seções')
  expect(descreverEscopo(por('FUNDO-01', 'FUNDO-02', 'FUNDO-03'))).toBe('Chapas de fundo')
  expect(descreverEscopo(por('LADO-ESQ', 'LADO-DIR', 'FUNDO-01', 'FUNDO-02', 'FUNDO-03'))).toBe('Lados · Chapas de fundo')
  expect(descreverEscopo(por('LADO-ESQ', 'FUNDO-02'))).toBe('Lado esquerdo · Fundo 02')
})

test('vagão aberto: mesmo objeto para a mesma configuração; os dados aceitam todas as chapas', () => {
  const a = vagaoAberto(v2, { secoes: ['FUNDO-01'] })
  expect(vagaoAberto(v2, { secoes: ['FUNDO-01'] })).toBe(a)
  expect(a.chapas.every(c => c.secaoId === 'FUNDO-01')).toBe(true)
  const lado = listarChapas(SECOES.filter(s => s.id === 'LADO-ESQ'))
  expect(lado.length).toBeGreaterThan(0)
  expect(lado.every(c => v2.ids.has(c.id))).toBe(true) // seção desligada não perde marcações ao carregar
})
