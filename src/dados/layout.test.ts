import * as THREE from 'three'
import { describe, expect, test } from 'vitest'
import type { Secao } from '../dominio/tipos'
import { CARRO, ESTRUTURA, PISO_INCLINACAO } from './estrutura'
import { layoutSecao, limites } from './layout'
import { SECOES, yRampa } from './secoes'

const secao = (id: string) => SECOES.find(s => s.id === id)!
const EPS = 1e-6

/** Vértices de cada chapa no sistema local da seção (retângulo ou contorno). */
function vertices(s: Secao) {
  return layoutSecao(s).map(c => ({
    c,
    v: (c.contorno ?? [[-c.larg / 2, -c.alt / 2], [c.larg / 2, -c.alt / 2], [c.larg / 2, c.alt / 2], [-c.larg / 2, c.alt / 2]])
      .map(([x, y]) => [c.pos[0] + x, c.pos[1] + y] as [number, number]),
  }))
}

function mundo(s: Secao, x: number, y: number) {
  const o = new THREE.Object3D()
  o.position.set(...s.transform.pos)
  o.rotation.set(...s.transform.rot)
  o.updateMatrixWorld()
  return o.localToWorld(new THREE.Vector3(x, y, 0))
}

describe.each(['LADO-ESQ', 'LADO-DIR'])('%s acompanha a rampa', id => {
  const s = secao(id)
  const pecas = vertices(s)

  test('nenhuma chapa passa do topo nem desce abaixo da rampa', () => {
    for (const { v } of pecas)
      for (const [x, y] of v) {
        expect(y).toBeLessThanOrEqual(EPS)
        const w = mundo(s, x, y)
        expect(w.y).toBeGreaterThanOrEqual(yRampa(w.z) - 0.01)
      }
  })

  test('a última chapa de cada coluna encosta na rampa', () => {
    const m = s.sub[0].matriz
    for (let c = 0; c < 12; c++) {
      const linhas = m.map((l, i) => (l[c] ? i : -1)).filter(i => i > 0)
      const ultima = pecas.find(p => p.c.id === `${id}-L${linhas[linhas.length - 1] + 1}-C${String(c + 1).padStart(2, '0')}`)!
      const baixo = [...ultima.v].sort((p, q) => p[1] - q[1]).slice(0, 2)
      expect(ultima.c.contorno).toBeDefined()
      for (const [x, y] of baixo) {
        const w = mundo(s, x, y)
        expect(Math.abs(w.y - yRampa(w.z))).toBeLessThan(0.05)
      }
    }
  })

  test('chapas de uma coluna se empilham sem sobrepor nem deixar vão', () => {
    const porColuna = new Map<number, { topo: number; base: number }[]>()
    for (const { c, v } of pecas) {
      if (c.modelo === 'P857') continue
      const col = Math.floor(c.pos[0] / (CARRO.largura / 12))
      const ys = v.map(([, y]) => y)
      porColuna.set(col, [...(porColuna.get(col) ?? []), { topo: Math.max(...ys), base: Math.min(...ys) }])
    }
    const tampa = layoutSecao(s).find(c => c.modelo === 'P857')!
    for (const pilha of porColuna.values()) {
      pilha.sort((a, b) => b.topo - a.topo)
      expect(pilha[0].topo).toBeCloseTo(tampa.pos[1] - tampa.alt / 2, 6)
      for (let i = 1; i < pilha.length; i++) expect(pilha[i].topo).toBeCloseTo(pilha[i - 1].base, 6)
    }
  })

  test('limites: largura do carro e altura da frente acima da rampa', () => {
    const b = limites(s)
    expect(b.x1 - b.x0).toBeCloseTo(CARRO.largura, 6)
    expect(b.y1 - b.y0).toBeCloseTo(CARRO.altura - yRampa(CARRO.largura / 2), 1)
  })
})

test('divisores ficam no meio das calotas do Fundo 02; a calota cobre as 2 fileiras de baixo', () => {
  const larg = CARRO.comprimento / 40
  const f2 = secao('FUNDO-02')
  const m = f2.sub[0].matriz
  for (const [i, c0] of [12, 26].entries()) {
    const x = -CARRO.comprimento / 2 + (c0 + 1) * larg
    const d = ESTRUTURA.find(p => p.id === `divisor-${i + 1}`)!
    expect(d.pos[0]).toBeCloseTo(x, 6)
    expect(ESTRUTURA.find(p => p.id === `sapata-${i + 1}`)!.pos[0]).toBeCloseTo(x, 6)
    expect(d.junto).toEqual([`FUNDO-0${i + 1}`, `FUNDO-0${i + 2}`])
    // colunas da calota no Fundo 02: chapas nas 3 fileiras de cima, vão nas 2 de baixo
    const cl = c0 - 12
    for (const k of [cl, cl + 1]) expect(m.slice(1).map(l => !!l[k])).toEqual([true, true, true, false, false])
  }
  expect(f2.transform.pos[0]).toBeCloseTo(-CARRO.comprimento / 2 + 12 * larg, 6)
  // a sapata vai da frente até o começo da 4ª fileira (2 fileiras de 6 na rampa)
  const sapata = ESTRUTURA.find(p => p.id === 'sapata-1')!
  const zs = sapata.perfil!.map(([z]) => z)
  const { zAlto, zBaixo } = PISO_INCLINACAO
  expect(Math.min(...zs)).toBeCloseTo(zBaixo - (2 * (zBaixo - zAlto)) / 6, 6)
})

test('limites de uma seção em grade = colunas × linhas', () => {
  const b = limites(secao('COMPORTA-01'))
  expect(b.x1 - b.x0).toBeCloseTo(CARRO.comprimento / 3, 6)
  expect(b.y1).toBeCloseTo(0, 6)
})
