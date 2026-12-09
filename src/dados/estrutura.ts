import type { Vec3 } from '../dominio/tipos'

/** Dimensões aproximadas do carro, em metros (proporções do desenho, não de fabricação). */
export const CARRO = { comprimento: 16, largura: 4.2, altura: 2.6 }

/** Rampa do piso: do fundo (alto, z−) para a frente (baixo, z+). y da superfície em função de z. */
export const PISO_INCLINACAO = { yAlto: 2.3, zAlto: -CARRO.largura / 2 + 0.05, yBaixo: 0.35, zBaixo: CARRO.largura / 2 - 0.1 }
export const yRampa = (z: number) => {
  const { yAlto, zAlto, yBaixo, zBaixo } = PISO_INCLINACAO
  return yAlto + ((yBaixo - yAlto) * (z - zAlto)) / (zBaixo - zAlto)
}

/**
 * caixa/cilindro: `tamanho` = dimensões. prisma: `perfil` (pontos [z, y] relativos a `pos`, no
 * plano transversal do carro) extrudado ao longo de x com espessura `tamanho[0]`.
 */
export interface PecaEstrutura {
  id: string; tipo: 'caixa' | 'cilindro' | 'prisma'; tamanho: Vec3; pos: Vec3; rot: Vec3; cor: string
  perfil?: [number, number][]
  /** seção que continua mostrando esta peça (meio apagada) quando aberta */
  junto?: string
}

const { comprimento: L, largura: W, altura: H } = CARRO
const MOD = L / 3
const prisma = (id: string, espessura: number, x: number, perfil: [number, number][], cor: string): PecaEstrutura =>
  ({ id, tipo: 'prisma', tamanho: [espessura, 0, 0], pos: [x, 0, 0], rot: [0, 0, 0], cor, perfil, junto: 'PISO' })

/*
 * Divisores (fotos + desenho): aleta encostada na frente, entre os módulos, com o topo
 * descendo rampa acima; sapata (856) em cunha sobre a última fileira do piso, ocupando
 * 2 colunas. Centro no limite das colunas 13|14 e 27|28 do piso (40 colunas).
 */
function divisores(): PecaEstrutura[] {
  const zf = W / 2 - 0.04 // face da frente, encostada nas comportas
  const alto = 1.75
  const fundo = zf - 1.7 // onde a aleta morre na rampa
  const sapata = 0.75 // comprimento da sapata rampa acima
  return [13, 27].flatMap((col, i) => {
    const x = -L / 2 + col * (L / 40)
    return [
      prisma(`divisor-${i + 1}`, 0.22, x, [[zf, yRampa(zf)], [zf, alto], [zf - 0.35, alto], [fundo, yRampa(fundo) + 0.02]], '#4a4f55'),
      prisma(`sapata-${i + 1}`, 0.74, x, [[zf, yRampa(zf)], [zf, yRampa(zf) + 0.42], [zf - 0.18, yRampa(zf) + 0.46],
        [zf - sapata, yRampa(zf - sapata) + 0.03], [zf - sapata, yRampa(zf - sapata)]], '#55595e'),
    ]
  })
}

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
  ...[-1, 1].map((s, i) => caixa(`parede-ponta-${i ? 'dir' : 'esq'}`, [0.08, H - 0.3, W + 0.12], [s * (L / 2 + 0.07), (H + 0.3) / 2, 0], '#2a2d31')),
  ...divisores(),
  caixa('chassi', [L - 1, 0.5, W - 0.6], [0, 0, 0], '#1f2225'),
  caixa('longarina-1', [L + 1.2, 0.3, 0.5], [0, -0.35, W / 2 - 0.5], '#26292c'),
  caixa('longarina-2', [L + 1.2, 0.3, 0.5], [0, -0.35, -W / 2 + 0.5], '#26292c'),
  ...[-6, -4.6, 4.6, 6].flatMap(x => [1.6, -1.6].map((z): PecaEstrutura =>
    ({ id: `roda-${x}-${z}`, tipo: 'cilindro', tamanho: [0.45, 0.22, 0.45], pos: [x, -0.55, z], rot: [Math.PI / 2, 0, 0], cor: '#1a1c1e' }))),
]
