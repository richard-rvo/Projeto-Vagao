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
/** fundo inteiro remontado: 40 colunas por fileira (borda com 20) */
const fundoInteiro = () => FUNDOS.map(id => SECOES.find(s => s.id === id)!.sub[0].matriz)
  .reduce((a, m) => a.map((l, i) => [...l, ...m[i]]))
const R = (m: string, n: number) => Array(n).fill(m)

test('chapas de fundo, somadas, têm as quantidades do desenho', () => {
  const soma: Record<string, number> = {}
  for (const id of FUNDOS) for (const [m, n] of Object.entries(contar()[id])) soma[m] = (soma[m] ?? 0) + n
  // desenho: 120 chapas 826 visíveis + as escondidas atrás dos divisores (6 por calota)
  expect(soma).toEqual({ P826: 124, P827: 28, P808: 16, P810: 16, P809: 4, P811: 4, P812: 2, P814: 16, P815: 2 })
  expect(FUNDOS.map(id => chapas.filter(c => c.secaoId === id).length)).toEqual([66, 80, 66])
})

test('borda: 812 nas pontas; Fundo 01 e 03 com 6, Fundo 02 com 8 (as da linha da capota 801 e as 815)', () => {
  const borda = (id: string) => SECOES.find(s => s.id === id)!.sub[0].matriz[0]
  expect(borda('FUNDO-01')).toEqual(['P812', ...R('P814', 5)])
  expect(borda('FUNDO-02')).toEqual([...R('P814', 3), 'P815', 'P815', ...R('P814', 3)])
  expect(borda('FUNDO-03')).toEqual([...R('P814', 5), 'P812'])
})

test('Fundo 01 e 03: 5 fileiras × 12 colunas (808, 809 e afins)', () => {
  for (const id of ['FUNDO-01', 'FUNDO-03']) {
    const m = SECOES.find(s => s.id === id)!.sub[0].matriz.slice(1)
    expect(m).toHaveLength(5)
    for (const l of m) expect(l.filter(Boolean)).toHaveLength(12)
  }
})

test('Fundo 02: 6 chapas acima de cada calota + 5 fileiras × 12 colunas no meio', () => {
  const m = SECOES.find(s => s.id === 'FUNDO-02')!.sub[0].matriz.slice(1)
  const calota = (c0: number) => m.flatMap(l => l.slice(c0, c0 + 2)).filter(Boolean)
  expect(calota(0)).toHaveLength(6)
  expect(calota(14)).toHaveLength(6)
  // a calota ocupa as 2 fileiras de baixo
  for (const l of m.slice(3)) for (const c of [0, 1, 14, 15]) expect(l[c]).toBeNull()
  expect(m.flatMap(l => l.slice(2, 14)).filter(Boolean)).toHaveLength(60)
})

test('fundo: borda de 20 chapas de 2 colunas; última fileira como no desenho', () => {
  const m = fundoInteiro()
  expect(m[0]).toEqual(['P812', ...R('P814', 8), 'P815', 'P815', ...R('P814', 8), 'P812'])
  expect(m[5].flatMap((x, i) => (x ? [] : [i]))).toEqual([12, 13, 26, 27])
  expect(m[4].flatMap((x, i) => (x ? [] : [i]))).toEqual([12, 13, 26, 27])
  expect(m[5].slice(0, 12)).toEqual(['P809', 'P809', ...R('P827', 10)])
  expect(m[5].slice(14, 26)).toEqual([...R('P827', 4), ...R('P811', 4), ...R('P827', 4)])
})

test('fundo: Fundo 02 começa na calota 01; o divisor fica no meio dela', () => {
  const x0 = FUNDOS.map(id => SECOES.find(s => s.id === id)!.transform.pos[0])
  const col = 16 / 40
  expect(x0[0]).toBeCloseTo(-8, 6)
  expect(x0[1]).toBeCloseTo(-8 + 12 * col, 6)
  expect(x0[2]).toBeCloseTo(-8 + 28 * col, 6)
})

describe('migração dos IDs do fundo', () => {
  const ids = new Set(chapas.map(c => c.id))
  const modelo = Object.fromEntries(chapas.map(c => [c.id, c.modelo]))
  /** fundo como era na versão 1: borda de 18 e cortes 13|14|13 */
  const V1_BORDA = [...R('P814', 8), 'P815', 'P815', ...R('P814', 8)]
  const V1_CORTES = [[0, 13, 0, 6], [13, 27, 6, 12], [27, 40, 12, 18]]
  const fileira = () => [...R('P808', 2), ...R('P826', 16), ...R('P810', 4), ...R('P826', 16), ...R('P808', 2)]
  const ultima = [...R('P809', 2), ...R('P827', 10), null, null, ...R('P827', 4), ...R('P811', 4), ...R('P827', 4), null, null, ...R('P827', 10), 'P809', 'P809']
  const v1 = [V1_BORDA, fileira(), fileira(), fileira(), fileira(), ultima]

  test('dados versão 1: cada chapa vai para a mesma chapa física; as 4 sob as calotas são descartadas', () => {
    const antigos = V1_CORTES.flatMap(([c0, c1, b0, b1], i) => v1.flatMap((l, li) =>
      l.slice(li === 0 ? b0 : c0, li === 0 ? b1 : c1).flatMap((x, ci) =>
        x ? [{ id: `FUNDO-0${i + 1}-L${li + 1}-C${String(ci + 1).padStart(2, '0')}`, x }] : [])))
    expect(antigos).toHaveLength(214)
    const novos = antigos.map(a => ({ ...a, novo: migrarId(a.id, 1) }))
    const removidos = novos.filter(n => !ids.has(n.novo))
    expect(removidos.map(r => r.id)).toEqual(['FUNDO-01-L5-C13', 'FUNDO-02-L5-C01', 'FUNDO-02-L5-C14', 'FUNDO-03-L5-C01'])
    for (const r of removidos) expect(r.novo).toMatch(/^REMOVIDA:/)
    const mantidos = novos.filter(n => ids.has(n.novo))
    expect(new Set(mantidos.map(n => n.novo)).size).toBe(210)
    for (const n of mantidos) expect(modelo[n.novo]).toBe(n.x)
    expect(migrarId('FUNDO-02-L2-C01', 1)).toBe('FUNDO-02-L2-C02')
    expect(migrarId('FUNDO-01-L1-C01', 1)).toBe('FUNDO-01-L1-C02')
    expect(migrarId('FUNDO-03-L1-C06', 1)).toBe('FUNDO-03-L1-C05')
  })

  test('dados versão 2 não mudam; outras seções nunca mudam', () => {
    expect(migrarId('FUNDO-02-L2-C01', 2)).toBe('FUNDO-02-L2-C01')
    expect(migrarId('COMPORTA-01-L1-C01', 1)).toBe('COMPORTA-01-L1-C01')
  })

  test('IDs do piso antigo (antes da divisão) vão direto para o fundo atual', () => {
    expect(migrarId('PISO-L2-C14', 1)).toBe('FUNDO-02-L2-C02')
    expect(migrarId('PISO-L1-C18', 1)).toBe('FUNDO-03-L1-C05')
    expect(migrarId('PISO-L1-C01', 1)).toBe('FUNDO-01-L1-C02')
    expect(migrarId('PISO-L6-C13', 1)).toMatch(/^REMOVIDA:/)
  })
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

test('totais: frente 107, lados 64, fundo 212, total 383', () => {
  const grupo = (g: string) => chapas.filter(c => SECOES.find(s => s.id === c.secaoId)!.grupo === g).length
  expect(grupo('frente')).toBe(107)
  expect(grupo('lados')).toBe(64)
  expect(grupo('fundo')).toBe(212)
  expect(chapas).toHaveLength(383)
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
  expect(new Set(chapas.map(c => c.id)).size).toBe(383)
})
