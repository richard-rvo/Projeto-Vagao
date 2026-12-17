import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test } from 'vitest'
import { SEQUENCIA_FUNDO } from '../dados/sequencia'

// o script roda no Google; as funções sem serviços do Google são testadas aqui
const gs = new Function(readFileSync(resolve('planilha/Code.gs'), 'utf8')
  + '\nreturn { validarOp, comoTexto, paraLinha, sementes, celula, senhaConfere }')()

const op = { aba: 'Chapas', vagao: 'vagao-02', chapa: 'FUNDO-01-L1-C01', status: 'concluida', data: null, obs: '' }

test('texto nunca vira fórmula', () => {
  expect(gs.comoTexto('=IMPORTXML("http://x")')).toBe('\'=IMPORTXML("http://x")')
  expect(gs.comoTexto('')).toBe('')
  expect(gs.paraLinha({ ...op, obs: '=1' })[4]).toBe("'=1")
})

test('recusa operação fora do formato', () => {
  expect(gs.validarOp(op)).toBe(true)
  expect(gs.validarOp({ ...op, chapa: 'GALERIA-01-SUP-L1-C01' })).toBe(true)
  expect(gs.validarOp({ aba: 'Diario', vagao: 'vagao-01', dia: '2026-12-16', planejado: null, desvio: '' })).toBe(true)
  for (const ruim of [null, { ...op, aba: 'X' }, { ...op, chapa: '=1' }, { ...op, status: 'ok' }, { ...op, obs: 'a'.repeat(501) },
    { aba: 'Diario', vagao: 'vagao-01', dia: '2026-12-16', planejado: -1, desvio: '' }])
    expect(gs.validarOp(ruim)).toBe(false)
})

test('data digitada na planilha volta como AAAA-MM-DD', () => {
  expect(gs.celula(new Date(2026, 11, 16), d => d.toISOString().slice(0, 10))).toBe('2026-12-16')
  expect(gs.celula(8, () => '')).toBe(8)
})

test('sementes são as 32 primeiras da sequência', () => {
  const { chapas, diario } = gs.sementes()
  expect(chapas.map((l: string[]) => l[1])).toEqual(SEQUENCIA_FUNDO.flat().slice(0, 32))
  expect(chapas.filter((l: string[]) => l[3] === '2026-12-09')).toHaveLength(14)
  expect(diario.map((l: string[]) => l[1])).toEqual(['2026-12-07', '2026-12-08', '2026-12-11'])
})

test('senha: confere como texto, sem espaços, e senha vazia nunca vale', () => {
  expect(gs.senhaConfere('vagao26', 'vagao26')).toBe(true)
  expect(gs.senhaConfere(1234, ' 1234 ')).toBe(true)
  expect(gs.senhaConfere('vagao26', 'Vagao26')).toBe(false)
  expect(gs.senhaConfere('', '')).toBe(false)
  expect(gs.senhaConfere(undefined, undefined)).toBe(false)
  expect(gs.senhaConfere('1234', 1234)).toBe(false)
})
