import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, test } from 'vitest'
import { listarChapas } from '../dominio/chapas'
import { SECOES, migrarId } from './secoes'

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

const FUNDOS = ['FUNDO-01', 'FUNDO-02', 'FUNDO-03']
/** fundo inteiro remontado: 40 colunas por fileira (borda com 18) */
const fundoInteiro = () => FUNDOS.map(id => SECOES.find(s => s.id === id)!.sub[0].matriz)
  .reduce((a, m) => a.map((l, i) => [...l, ...m[i]]))

test('chapas de fundo, somadas, têm as quantidades do desenho', () => {
  const soma: Record<string, number> = {}
  for (const id of FUNDOS) for (const [m, n] of Object.entries(contar()[id])) soma[m] = (soma[m] ?? 0) + n
  expect(soma).toEqual({ P826: 128, P827: 28, P808: 16, P810: 16, P809: 4, P811: 4, P814: 16, P815: 2 })
  expect(FUNDOS.map(id => chapas.filter(c => c.secaoId === id).length)).toEqual([70, 74, 70])
})

test('fundo: fileiras do meio completas; última só com vão sob as sapatas dos divisores', () => {
  const m = fundoInteiro()
  expect(m[0]).toEqual([...Array(8).fill('P814'), 'P815', 'P815', ...Array(8).fill('P814')])
  for (const l of m.slice(1, 5)) expect(l.filter(Boolean)).toHaveLength(40)
  const vaos = m[5].flatMap((x, i) => (x ? [] : [i]))
  expect(vaos).toEqual([12, 13, 26, 27])
  expect(m[5].slice(0, 12)).toEqual(['P809', 'P809', ...Array(10).fill('P827')])
  expect(m[5].slice(14, 26)).toEqual([...Array(4).fill('P827'), ...Array(4).fill('P811'), ...Array(4).fill('P827')])
})

test('fundo: cada seção começa num divisor, como as comportas começam num módulo', () => {
  const x0 = FUNDOS.map(id => SECOES.find(s => s.id === id)!.transform.pos[0])
  const col = 16 / 40
  expect(x0[0]).toBeCloseTo(-8, 6)
  expect(x0[1]).toBeCloseTo(-8 + 13 * col, 6)
  expect(x0[2]).toBeCloseTo(-8 + 27 * col, 6)
})

test('IDs salvos do piso antigo migram para a chapa certa do fundo', () => {
  const ids = new Set(chapas.map(c => c.id))
  const modelo = Object.fromEntries(chapas.map(c => [c.id, c.modelo]))
  const m = fundoInteiro()
  // todas as chapas antigas existem depois da migração, sem colisão, com o mesmo modelo
  const antigos = m.flatMap((l, li) => l.flatMap((x, ci) => (x ? [{ id: `PISO-L${li + 1}-C${String(ci + 1).padStart(2, '0')}`, x }] : [])))
  expect(antigos).toHaveLength(214)
  const novos = antigos.map(a => migrarId(a.id))
  expect(new Set(novos).size).toBe(214)
  for (const [i, n] of novos.entries()) {
    expect(ids.has(n)).toBe(true)
    expect(modelo[n]).toBe(antigos[i].x)
  }
  expect(migrarId('PISO-L2-C14')).toBe('FUNDO-02-L2-C01')
  expect(migrarId('PISO-L1-C18')).toBe('FUNDO-03-L1-C06')
  expect(migrarId('COMPORTA-01-L1-C01')).toBe('COMPORTA-01-L1-C01')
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

test('totais: frente 107, lados 64, fundo 214, total 385', () => {
  const grupo = (g: string) => chapas.filter(c => SECOES.find(s => s.id === c.secaoId)!.grupo === g).length
  expect(grupo('frente')).toBe(107)
  expect(grupo('lados')).toBe(64)
  expect(grupo('fundo')).toBe(214)
  expect(chapas).toHaveLength(385)
})

test('seções, ordem, grupos e ações', () => {
  expect(SECOES.map(s => s.id)).toEqual(['COMPORTA-01', 'COMPORTA-02', 'COMPORTA-03', 'GALERIA-01', 'GALERIA-02', 'GALERIA-03', 'LADO-ESQ', 'LADO-DIR', 'FUNDO-01', 'FUNDO-02', 'FUNDO-03'])
  for (const s of SECOES) {
    const fundo = s.id.startsWith('FUNDO')
    expect(s.acao).toBe(fundo ? 'reparo' : 'troca')
    expect(s.grupo).toBe(fundo ? 'fundo' : s.id.startsWith('LADO') ? 'lados' : 'frente')
  }
})

test('IDs únicos', () => {
  expect(new Set(chapas.map(c => c.id)).size).toBe(385)
})
