import { expect, test } from 'vitest'
import { DADOS_VAZIOS, aplicar, enfileirar, lerJson, lerRemoto, migracao, opsDeData, semEnviadas, type Op } from './dados'

const op = (obs: string): Op => ({ aba: 'Chapas', vagao: 'vagao-02', chapa: 'FUNDO-01-L1-C01', status: 'concluida', data: '2026-12-16', obs })

test('fila: mesma chave substitui; edição durante o envio não se perde', () => {
  expect(enfileirar([op('a')], op('b'))).toEqual([op('b')])
  expect(semEnviadas([op('b')], [op('a')])).toEqual([op('b')])
  expect(semEnviadas([op('a')], [op('a')])).toEqual([])
})

test('aplicar não altera o objeto de origem', () => {
  const d = aplicar(DADOS_VAZIOS, [op('a'), { aba: 'Diario', vagao: 'vagao-02', dia: '2026-12-16', planejado: 8, desvio: 'x' }])
  expect(d.chapas['vagao-02']['FUNDO-01-L1-C01'].obs).toBe('a')
  expect(d.diario['vagao-02']['2026-12-16']).toEqual({ planejado: 8, desvio: 'x' })
  expect(DADOS_VAZIOS).toEqual({ chapas: {}, diario: {} })
})

test('planilha editada à mão', () => {
  const d = lerRemoto({ chapas: [
    { vagao: 'vagao-02', chapa: 'FUNDO-01-L1-C01', status: ' Substituida ', data: '16/12/2026', obs: '' },
    { vagao: 'vagao-02', chapa: 'FUNDO-01-L1-C02', status: 'feito', data: '', obs: '' },
    { vagao: 'vagao-09', chapa: 'FUNDO-01-L1-C01', status: 'concluida', data: '', obs: '' },
    { vagao: '', chapa: '', status: '', data: '', obs: '' },
  ], diario: [{ vagao: 'vagao-02', dia: '15/12/2026', planejado: '', desvio: 'Chuva' }] })
  expect(d.chapas).toEqual({ 'vagao-02': { 'FUNDO-01-L1-C01': { status: 'substituida', data: '2026-12-16', obs: '' } } })
  expect(d.diario['vagao-02']['2026-12-15']).toEqual({ planejado: null, desvio: 'Chuva' })
})

test('resposta sem as duas abas não vira dados', () => {
  expect(() => lerRemoto({})).toThrow()
  expect(() => lerRemoto(null)).toThrow()
})

test('migração sobe só o que falta', () => {
  const r = { status: 'concluida', data: '2026-12-15', obs: '' } as const
  const ops = migracao({ 'vagao-02': { A: r, B: r } }, { chapas: { 'vagao-02': { A: r } }, diario: {} })
  expect(ops.map(o => o.aba === 'Chapas' && o.chapa)).toEqual(['B'])
})

test('cópia local corrompida vira o padrão', () => {
  expect(lerJson('{', [])).toEqual([])
  expect(lerJson(null, [])).toEqual([])
  expect(lerJson('[1]', [])).toEqual([1])
})

test('valor digitado além do limite do script não trava o envio', () => {
  const d = lerRemoto({
    chapas: [{ vagao: 'vagao-02', chapa: 'FUNDO-01-L1-C01', status: 'concluida', data: '', obs: 'x'.repeat(600) }],
    diario: [{ vagao: 'vagao-02', dia: '2026-12-16', planejado: 5000, desvio: 'y'.repeat(600) }],
  })
  expect(d.chapas['vagao-02']['FUNDO-01-L1-C01'].obs).toHaveLength(500)
  expect(d.diario['vagao-02']['2026-12-16']).toEqual({ planejado: null, desvio: 'y'.repeat(500) })
})

test('mudar a data de várias chapas mantém status e observação', () => {
  const m = { A: { status: 'concluida', data: '2026-12-17', obs: 'ok' }, B: { status: 'concluida', data: '2026-12-17', obs: '' } } as const
  expect(opsDeData('vagao-01', m, ['A', 'B'], '2026-12-16')).toEqual([
    { aba: 'Chapas', vagao: 'vagao-01', chapa: 'A', status: 'concluida', data: '2026-12-16', obs: 'ok' },
    { aba: 'Chapas', vagao: 'vagao-01', chapa: 'B', status: 'concluida', data: '2026-12-16', obs: '' },
  ])
})
