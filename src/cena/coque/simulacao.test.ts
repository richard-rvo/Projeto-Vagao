import { describe, expect, test } from 'vitest'
import { CARRO, yRampa } from '../../dados/estrutura'
import { calorEm, gerarCarga, passo, posicaoEm, superficie } from './simulacao'

const c = gerarCarga(7)
const p = { x: 0, y: 0, z: 0 }

describe('carga de coque', () => {
  test('enche a caçamba com alguns milhares de pedaços', () => {
    expect(c.n).toBeGreaterThan(2500)
    expect(c.n).toBeLessThan(7000)
  })

  test('todo pedaço repousa dentro da caçamba, acima do piso e abaixo da borda', () => {
    for (let i = 0; i < c.n; i++) {
      const [x, y, z] = c.alvo.subarray(i * 3, i * 3 + 3)
      expect(Math.abs(x)).toBeLessThan(CARRO.comprimento / 2)
      expect(Math.abs(z)).toBeLessThan(CARRO.largura / 2)
      expect(y).toBeGreaterThan(yRampa(z))
      expect(y).toBeLessThanOrEqual(CARRO.altura)
    }
  })

  test('a superfície fica acima do piso em toda a caçamba', () => {
    for (let z = -2; z <= 2; z += 0.25) expect(superficie(0, z)).toBeGreaterThan(yRampa(z) + 0.2)
  })

  test('a queda termina exatamente no lugar de repouso', () => {
    for (const i of [0, 100, c.n - 1]) {
      expect(posicaoEm(c, i, c.saida[i] - 0.01, p)).toBe('oculto')
      expect(posicaoEm(c, i, c.saida[i] + c.voo[i] / 2, p)).toBe('voando')
      expect(p.y).toBeGreaterThan(c.alvo[i * 3 + 1])
      const fim = c.saida[i] + c.voo[i] - 1e-6
      posicaoEm(c, i, fim, p)
      expect(p.x).toBeCloseTo(c.alvo[i * 3], 3)
      expect(p.y).toBeCloseTo(c.alvo[i * 3 + 1], 3)
      expect(p.z).toBeCloseTo(c.alvo[i * 3 + 2], 3)
    }
  })

  test('ao fim da carga tudo pousou', () => {
    for (let i = 0; i < c.n; i++) expect(posicaoEm(c, i, c.duracaoCarga, p)).toBe('pousado')
  })

  test('mesma semente, mesma carga', () => {
    expect(gerarCarga(7).alvo).toEqual(c.alvo)
  })
})

describe('apagamento', () => {
  test('o coque começa quente e termina frio', () => {
    for (let i = 0; i < c.n; i += 37) {
      expect(calorEm(c, i, 0)).toBeGreaterThan(0.6)
      expect(calorEm(c, i, c.duracaoApagamento)).toBe(0)
    }
  })

  test('o calor só diminui', () => {
    for (let i = 0; i < c.n; i += 101) {
      let antes = Infinity
      for (let t = 0; t <= c.duracaoApagamento; t += 0.25) {
        const k = calorEm(c, i, t)
        expect(k).toBeLessThanOrEqual(antes)
        antes = k
      }
    }
  })

  test('a superfície apaga antes do fundo da pilha', () => {
    const media = (raso: boolean) => {
      let s = 0, k = 0
      for (let i = 0; i < c.n; i++)
        if ((c.profundidade[i] < 0.2) === raso) { s += c.inicioFrio[i]; k++ }
      return s / k
    }
    expect(media(true)).toBeLessThan(media(false))
  })
})

test('encher e apagar andam no dobro da velocidade; parado, no tempo real', () => {
  expect(passo(0.016, true)).toBeCloseTo(0.032)
  expect(passo(1, true)).toBeCloseTo(0.1) // quadro lento não vira salto
  expect(passo(0.016, false)).toBeCloseTo(0.016)
})
