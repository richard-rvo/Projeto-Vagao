import { describe, expect, test } from 'vitest'
import type { Dados } from './dados'
import { linhasRegistro, opsDoRegistro } from './registro'

const r = (status: 'concluida' | 'pendente', data: string | null) => ({ status, data, obs: '' }) as const
const dados: Dados = {
  chapas: {
    'vagao-01': { A: r('concluida', '2026-12-16'), B: r('concluida', '2026-12-16'), P: r('pendente', null) },
    'vagao-02': { C: r('concluida', '2026-12-15'), D: r('concluida', null) },
  },
  diario: { 'vagao-02': { '2026-12-15': { planejado: null, desvio: 'Chuva' }, '2026-12-14': { planejado: null, desvio: '' } } },
}

test('uma linha por dia e vagão, do mais novo ao mais antigo', () => {
  expect(linhasRegistro(dados, { 'vagao-02': ['2026-12-17', '2026-12-18'] }, '2026-12-17')).toEqual([
    { dia: '2026-12-17', vagaoId: 'vagao-02', chapas: ['D'], texto: '' },
    { dia: '2026-12-16', vagaoId: 'vagao-01', chapas: ['A', 'B'], texto: '' },
    { dia: '2026-12-15', vagaoId: 'vagao-02', chapas: ['C'], texto: 'Chuva' },
  ])
})

test('dia de reparo sem chapa aparece vazio; o futuro e o texto em branco não', () => {
  const l = linhasRegistro({ chapas: {}, diario: dados.diario }, { 'vagao-01': ['2026-12-17', '2026-12-18'] }, '2026-12-17')
  expect(l.map(x => [x.dia, x.vagaoId, x.chapas.length])).toEqual([['2026-12-17', 'vagao-01', 0], ['2026-12-15', 'vagao-02', 0]])
})

describe('opsDoRegistro', () => {
  const d: Dados = {
    chapas: { 'vagao-01': { A: r('concluida', '2026-12-16'), B: { status: 'substituida', data: '2026-12-16', obs: 'trocada' }, P: r('pendente', null) } },
    diario: { 'vagao-01': { '2026-12-16': { planejado: 12, desvio: 'Emergência' } } },
  }
  const linha = { dia: '2026-12-16', vagaoId: 'vagao-01', chapas: ['A', 'B'], texto: 'Emergência' }

  test('mudar o dia leva as chapas e a anotação, mantendo status e observação', () => {
    expect(opsDoRegistro(d, linha, { ...linha, dia: '2026-12-15' })).toEqual([
      { aba: 'Diario', vagao: 'vagao-01', dia: '2026-12-16', planejado: 12, desvio: '' },
      { aba: 'Chapas', vagao: 'vagao-01', chapa: 'A', status: 'concluida', data: '2026-12-15', obs: '' },
      { aba: 'Chapas', vagao: 'vagao-01', chapa: 'B', status: 'substituida', data: '2026-12-15', obs: 'trocada' },
      { aba: 'Diario', vagao: 'vagao-01', dia: '2026-12-15', planejado: null, desvio: 'Emergência' },
    ])
  })

  test('chapa tirada volta a pendente e chapa nova entra concluída no dia', () => {
    expect(opsDoRegistro(d, linha, { ...linha, chapas: ['A', 'P'] })).toEqual([
      { aba: 'Chapas', vagao: 'vagao-01', chapa: 'B', status: 'pendente', data: null, obs: 'trocada' },
      { aba: 'Chapas', vagao: 'vagao-01', chapa: 'P', status: 'concluida', data: '2026-12-16', obs: '' },
    ])
  })

  test('trocar o vagão devolve as chapas do antigo e lança no novo', () => {
    const ops = opsDoRegistro(d, linha, { dia: '2026-12-16', vagaoId: 'vagao-02', chapas: ['X'], texto: 'Outro' })
    expect(ops.map(o => [o.aba, o.vagao, o.aba === 'Chapas' ? o.chapa + ':' + o.status : o.desvio])).toEqual([
      ['Chapas', 'vagao-01', 'A:pendente'], ['Chapas', 'vagao-01', 'B:pendente'], ['Diario', 'vagao-01', ''],
      ['Chapas', 'vagao-02', 'X:concluida'], ['Diario', 'vagao-02', 'Outro'],
    ])
  })

  test('apagar devolve tudo a pendente e limpa a anotação, sem mexer no resto', () => {
    expect(opsDoRegistro(d, linha, null)).toEqual([
      { aba: 'Chapas', vagao: 'vagao-01', chapa: 'A', status: 'pendente', data: null, obs: '' },
      { aba: 'Chapas', vagao: 'vagao-01', chapa: 'B', status: 'pendente', data: null, obs: 'trocada' },
      { aba: 'Diario', vagao: 'vagao-01', dia: '2026-12-16', planejado: 12, desvio: '' },
    ])
  })

  test('registro novo sem texto mantém a anotação que o dia já tinha; sem mudança, nada a gravar', () => {
    expect(opsDoRegistro(d, null, { ...linha, chapas: [], texto: '' })).toEqual([])
    expect(opsDoRegistro(d, linha, linha)).toEqual([])
  })
})
