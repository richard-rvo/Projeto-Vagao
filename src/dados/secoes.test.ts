import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, test } from 'vitest'
import { listarChapas } from '../dominio/chapas'
import { SECOES } from './secoes'

const chapas = listarChapas(SECOES)

/** chave "SECAO[|SUB]" → { modelo: qtd } */
function contar(): Record<string, Record<string, number>> {
  const r: Record<string, Record<string, number>> = {}
  for (const c of chapas) {
    const k = c.secaoId + (c.subId ? '|' + c.subId : '')
    r[k] ??= {}
    r[k][c.modelo] = (r[k][c.modelo] ?? 0) + 1
  }
  return r
}

function listaOficial(): Record<string, Record<string, number>> {
  const csv = readFileSync(resolve(process.cwd(), 'docs/referencias/lista-chapas.csv'), 'utf8').trim().split('\n').slice(1)
  const r: Record<string, Record<string, number>> = {}
  for (const linha of csv) {
    const [secao, posicao, modelo, qtd] = linha.split(',')
    const m = secao.match(/^(Comporta|Galeria) (\d\d)$/)
    let k: string
    if (m) k = `${m[1].toUpperCase()}-${m[2]}` + (m[1] === 'Galeria' ? (posicao === 'Superior' ? '|SUP' : '|INF') : '')
    else k = secao === 'Lado esquerdo' ? 'LADO-ESQ' : 'LADO-DIR'
    r[k] ??= {}
    r[k][modelo] = (r[k][modelo] ?? 0) + Number(qtd)
  }
  return r
}

describe('matrizes conferem com a lista oficial', () => {
  const nossas = contar()
  const oficial = listaOficial()
  for (const [k, modelos] of Object.entries(oficial))
    test(k, () => expect(nossas[k]).toEqual(modelos))
})

test('piso tem as quantidades do desenho', () => {
  expect(contar().PISO).toEqual({ P826: 120, P827: 28, P808: 16, P810: 16, P809: 4, P811: 4, P814: 16, P815: 2 })
})

test('totais: frente 107, lados 64, piso 206, total 377', () => {
  const grupo = (g: string) => chapas.filter(c => SECOES.find(s => s.id === c.secaoId)!.grupo === g).length
  expect(grupo('frente')).toBe(107)
  expect(grupo('lados')).toBe(64)
  expect(grupo('piso')).toBe(206)
  expect(chapas).toHaveLength(377)
})

test('seções, ordem, grupos e ações', () => {
  expect(SECOES.map(s => s.id)).toEqual(['COMPORTA-01', 'COMPORTA-02', 'COMPORTA-03', 'GALERIA-01', 'GALERIA-02', 'GALERIA-03', 'LADO-ESQ', 'LADO-DIR', 'PISO'])
  for (const s of SECOES) {
    expect(s.acao).toBe(s.id === 'PISO' ? 'reparo' : 'troca')
    expect(s.grupo).toBe(s.id === 'PISO' ? 'piso' : s.id.startsWith('LADO') ? 'lados' : 'frente')
  }
})

test('IDs únicos', () => {
  expect(new Set(chapas.map(c => c.id)).size).toBe(377)
})
