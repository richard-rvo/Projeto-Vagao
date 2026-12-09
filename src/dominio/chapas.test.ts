import { describe, expect, test } from 'vitest'
import { idChapa, listarChapas } from './chapas'
import type { Secao } from './tipos'

const secao = (id: string, sub: Secao['sub']): Secao => ({
  id, nome: id, grupo: 'frente', acao: 'troca',
  celula: { larg: 1, alt: 1 }, transform: { pos: [0, 0, 0], rot: [0, 0, 0] }, sub,
})

describe('idChapa', () => {
  test('inclui sub-seção e coluna com 2 dígitos', () => {
    expect(idChapa('GALERIA-02', 'SUP', 1, 3)).toBe('GALERIA-02-SUP-L1-C03')
  })
  test('sem sub-seção, linha sem preenchimento', () => {
    expect(idChapa('PISO', null, 4, 12)).toBe('PISO-L4-C12')
  })
})

describe('listarChapas', () => {
  test('ignora células vazias e numera a partir de 1', () => {
    const chapas = listarChapas([secao('X', [{ id: null, nome: 'X', matriz: [['P1', null], ['P2', 'P2']] }])])
    expect(chapas).toHaveLength(3)
    expect(chapas[1]).toEqual({ id: 'X-L2-C01', secaoId: 'X', subId: null, linha: 2, coluna: 1, modelo: 'P2' })
  })
  test('gera IDs únicos entre sub-seções', () => {
    const chapas = listarChapas([secao('G', [
      { id: 'SUP', nome: 'Superior', matriz: [['P1', 'P1']] },
      { id: 'INF', nome: 'Inferior', matriz: [['P2', 'P2']] },
    ])])
    const ids = chapas.map(c => c.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toEqual(['G-SUP-L1-C01', 'G-SUP-L1-C02', 'G-INF-L1-C01', 'G-INF-L1-C02'])
  })
})
