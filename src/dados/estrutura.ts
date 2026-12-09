import type { Vec3 } from '../dominio/tipos'

/** Dimensões aproximadas do carro, em metros (proporções do desenho, não de fabricação). */
export const CARRO = { comprimento: 16, largura: 4.2, altura: 2.6 }

export interface PecaEstrutura { id: string; tipo: 'caixa' | 'cilindro'; tamanho: Vec3; pos: Vec3; rot: Vec3; cor: string }

const { comprimento: L, largura: W, altura: H } = CARRO
const MOD = L / 3
const caixa = (id: string, tamanho: Vec3, pos: Vec3, cor = '#2b2e32', rot: Vec3 = [0, 0, 0]): PecaEstrutura =>
  ({ id, tipo: 'caixa', tamanho, pos, rot, cor })

/** Peças não acompanhadas: só dão forma ao carro (sem clique, fora do progresso). */
export const ESTRUTURA: PecaEstrutura[] = [
  caixa('parede-longa', [L, H - 0.3, 0.08], [0, (H + 0.3) / 2, -W / 2 - 0.06], '#2a2d31'),
  ...Array.from({ length: 13 }, (_, i) => caixa(`nervura-${i}`, [0.12, H - 0.2, 0.16], [-L / 2 + (i * L) / 12, H / 2 + 0.1, -W / 2 - 0.17], '#33373c')),
  ...Array.from({ length: 4 }, (_, i) => caixa(`coluna-frente-${i}`, [0.18, H - 0.1, 0.22], [-L / 2 + i * MOD, H / 2 + 0.05, W / 2 + 0.14], '#33373c')),
  caixa('borda-frente', [L + 0.4, 0.16, 0.3], [0, H + 0.08, W / 2 + 0.08], '#3a3f44'),
  caixa('borda-tras', [L + 0.4, 0.16, 0.3], [0, H + 0.08, -W / 2 - 0.1], '#3a3f44'),
  caixa('borda-esq', [0.2, 0.16, W + 0.5], [-L / 2 - 0.1, H + 0.08, 0], '#3a3f44'),
  caixa('borda-dir', [0.2, 0.16, W + 0.5], [L / 2 + 0.1, H + 0.08, 0], '#3a3f44'),
  caixa('divisor-1', [0.1, 1.5, 2.7], [-L / 2 + 10.5 * (L / 40), 1.5, 0.2], '#3a3f44'),
  caixa('divisor-2', [0.1, 1.5, 2.7], [-L / 2 + 29.5 * (L / 40), 1.5, 0.2], '#3a3f44'),
  caixa('chassi', [L - 1, 0.5, W - 0.6], [0, 0, 0], '#1f2225'),
  caixa('longarina-1', [L + 1.2, 0.3, 0.5], [0, -0.35, W / 2 - 0.5], '#26292c'),
  caixa('longarina-2', [L + 1.2, 0.3, 0.5], [0, -0.35, -W / 2 + 0.5], '#26292c'),
  ...[-6, -4.6, 4.6, 6].flatMap(x => [1.6, -1.6].map((z): PecaEstrutura =>
    ({ id: `roda-${x}-${z}`, tipo: 'cilindro', tamanho: [0.45, 0.22, 0.45], pos: [x, -0.55, z], rot: [Math.PI / 2, 0, 0], cor: '#1a1c1e' }))),
]
