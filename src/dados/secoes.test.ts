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
  expect(contar().PISO).toEqual({ P826: 128, P827: 28, P808: 16, P810: 16, P809: 4, P811: 4, P814: 16, P815: 2 })
})

test('piso: fileiras do meio completas; última só com vão sob as sapatas dos divisores', () => {
  const m = SECOES.find(s => s.id === 'PISO')!.sub[0].matriz
  for (const l of m.slice(1, 5)) expect(l.filter(Boolean)).toHaveLength(40)
  const vaos = m[5].flatMap((x, i) => (x ? [] : [i]))
  expect(vaos).toEqual([12, 13, 26, 27])
  expect(m[5].slice(0, 12)).toEqual(['P809', 'P809', ...Array(10).fill('P827')])
  expect(m[5].slice(14, 26)).toEqual([...Array(4).fill('P827'), ...Array(4).fill('P811'), ...Array(4).fill('P827')])
})

test('lados: pilhas por coluna como no desenho (traseira → frente)', () => {
  const colunas = (id: string) => {
    const s = SECOES.find(x => x.id === id)!
    const m = s.sub[0].matriz.slice(1)
    const cols = Array.from({ length: 12 }, (_, c) => m.map(l => l[c]).filter(Boolean).map(x => x!.slice(1)).join(','))
    return s.transform.rot[1] > 0 ? cols.reverse() : cols // ESQ é desenhado da frente para trás
  }
  expect(colunas('LADO-DIR')).toEqual(['829', '819', '823,822', '823,819', '816,822', '816,819', '816,823,822', '816,823,819',
    '816,816,822', '816,816,819', '816,816,823,822', '816,816,823,820'])
  expect(colunas('LADO-ESQ')).toEqual(['828', '817', '823,821', '823,817', '816,821', '816,817', '816,823,821', '816,823,817',
    '816,816,821', '816,816,817', '816,816,823,821', '816,816,823,818'])
})

test('totais: frente 107, lados 64, piso 214, total 385', () => {
  const grupo = (g: string) => chapas.filter(c => SECOES.find(s => s.id === c.secaoId)!.grupo === g).length
  expect(grupo('frente')).toBe(107)
  expect(grupo('lados')).toBe(64)
  expect(grupo('piso')).toBe(214)
  expect(chapas).toHaveLength(385)
})

test('seções, ordem, grupos e ações', () => {
  expect(SECOES.map(s => s.id)).toEqual(['COMPORTA-01', 'COMPORTA-02', 'COMPORTA-03', 'GALERIA-01', 'GALERIA-02', 'GALERIA-03', 'LADO-ESQ', 'LADO-DIR', 'PISO'])
  for (const s of SECOES) {
    expect(s.acao).toBe(s.id === 'PISO' ? 'reparo' : 'troca')
    expect(s.grupo).toBe(s.id === 'PISO' ? 'piso' : s.id.startsWith('LADO') ? 'lados' : 'frente')
  }
})

test('IDs únicos', () => {
  expect(new Set(chapas.map(c => c.id)).size).toBe(385)
})
