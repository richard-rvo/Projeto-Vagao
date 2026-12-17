import { expect, test } from 'vitest'
import type { Dados } from './dados'
import { linhasRegistro } from './registro'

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
