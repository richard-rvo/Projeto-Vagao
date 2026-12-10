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
  /** seções que continuam mostrando esta peça (meio apagada) quando abertas */
  junto?: string[]
}

const { comprimento: L, largura: W, altura: H } = CARRO
const MOD = L / 3
const prisma = (id: string, espessura: number, x: number, perfil: [number, number][], cor: string, junto?: string[]): PecaEstrutura =>
  junto ? { id, tipo: 'prisma', tamanho: [espessura, 0, 0], pos: [x, 0, 0], rot: [0, 0, 0], cor, perfil, junto }
    : { id, tipo: 'prisma', tamanho: [espessura, 0, 0], pos: [x, 0, 0], rot: [0, 0, 0], cor, perfil }
const cilindro = (id: string, raio: number, comp: number, pos: Vec3, rot: Vec3, cor: string): PecaEstrutura =>
  ({ id, tipo: 'cilindro', tamanho: [raio, comp, raio], pos, rot, cor })

/*
 * Divisores (fotos + desenho): aleta encostada na frente, entre os módulos, com o topo
 * descendo rampa acima; calota/sapata (856) em cunha sobre as 2 últimas fileiras do piso,
 * ocupando 2 colunas. Centro no limite das colunas 13|14 e 27|28 do piso (40 colunas), no meio
 * das 2 colunas de cada calota (dados/secoes.ts, CALOTAS).
 */
function divisores(): PecaEstrutura[] {
  const zf = W / 2 - 0.04 // face da frente, encostada nas comportas
  const alto = 1.75
  const fundo = zf - 1.7 // onde a aleta morre na rampa
  const { zAlto, zBaixo } = PISO_INCLINACAO
  const sapata = (2 * (zBaixo - zAlto)) / 6 + (zf - zBaixo) // cobre as 2 fileiras de baixo (6 fileiras na rampa)
  return [13, 27].flatMap((col, i) => {
    const x = -L / 2 + col * (L / 40)
    const junto = [`FUNDO-0${i + 1}`, `FUNDO-0${i + 2}`] // fica entre duas seções do fundo
    return [
      prisma(`divisor-${i + 1}`, 0.22, x, [[zf, yRampa(zf)], [zf, alto], [zf - 0.35, alto], [fundo, yRampa(fundo) + 0.02]], '#3a3f44', junto),
      prisma(`sapata-${i + 1}`, 0.74, x, [[zf, yRampa(zf)], [zf, yRampa(zf) + 0.42], [zf - 0.18, yRampa(zf) + 0.46],
        [zf - sapata, yRampa(zf - sapata) + 0.03], [zf - sapata, yRampa(zf - sapata)]], '#43484d', junto),
    ]
  })
}

const caixa = (id: string, tamanho: Vec3, pos: Vec3, cor = '#2b2e32', rot: Vec3 = [0, 0, 0]): PecaEstrutura =>
  ({ id, tipo: 'caixa', tamanho, pos, rot, cor })

// Aço escuro, discreto: a estrutura é contexto, quem chama atenção são as chapas.
const ACO = '#2a2d31' // chapa externa
const PERFIL = '#33373c' // nervuras, cintas, colunas
const BORDA = '#3a3f44' // borda superior
const CHASSI = '#1f2225'
const RODA = '#1a1c1e'
const Y_COMPORTA = 1.25
const X_TRUQUE = 5.3
const Y_EIXO = -0.52
const R_RODA = 0.42

/** Borda superior da frente/fundo: perfil grosso com topo chanfrado (fotos). s = +1 frente, −1 fundo. */
const borda = (s: 1 | -1): [number, number][] => {
  const zi = s * (W / 2 - 0.04), ze = s * (W / 2 + 0.32)
  const pts: [number, number][] = [[zi, H - 0.06], [ze, H - 0.06], [ze, H + 0.1], [s * (W / 2 + 0.16), H + 0.2], [zi, H + 0.2]]
  return s > 0 ? pts : pts.reverse()
}

/** Peças não acompanhadas: só dão forma ao carro (sem clique, fora do progresso). */
export const ESTRUTURA: PecaEstrutura[] = [
  // fundo (parede longa): chapa, nervuras verticais e cintas
  caixa('parede-longa', [L, H - 0.3, 0.08], [0, (H + 0.3) / 2, -W / 2 - 0.06], ACO),
  ...Array.from({ length: 13 }, (_, i) => caixa(`nervura-${i}`, [0.12, H - 0.2, 0.16], [-L / 2 + (i * L) / 12, H / 2 + 0.1, -W / 2 - 0.18], PERFIL)),
  ...[0.95, 1.85].map((y, i) => caixa(`cinta-fundo-${i}`, [L, 0.12, 0.12], [0, y, -W / 2 - 0.3], PERFIL)),
  // frente: colunas entre módulos, viga entre galeria e comporta, soleira e eixos das comportas
  ...Array.from({ length: 4 }, (_, i) => caixa(`coluna-frente-${i}`, [0.24, H - 0.1, 0.3], [-L / 2 + i * MOD, H / 2 + 0.05, W / 2 + 0.17], PERFIL)),
  caixa('viga-comporta', [L, 0.16, 0.2], [0, Y_COMPORTA, W / 2 + 0.13], PERFIL),
  caixa('soleira-frente', [L + 0.2, 0.2, 0.34], [0, 0.26, W / 2 + 0.06], PERFIL),
  ...[0, 1, 2].map(i => cilindro(`eixo-comporta-${i}`, 0.06, MOD - 0.5, [-L / 2 + (i + 0.5) * MOD, Y_COMPORTA + 0.14, W / 2 + 0.28], [0, 0, Math.PI / 2], '#2b2e32')),
  ...[0, 1, 2].flatMap(i => [-1, 1].map(s => caixa(`braco-comporta-${i}-${s}`, [0.1, 0.9, 0.08],
    [-L / 2 + (i + 0.5) * MOD + s * (MOD / 2 - 0.45), 0.85, W / 2 + 0.3], PERFIL))),
  // borda superior, chanfrada, com olhais de içamento
  prisma('borda-frente', L + 0.4, 0, borda(1), BORDA),
  prisma('borda-fundo', L + 0.4, 0, borda(-1), BORDA),
  ...[-1, 1].map((s, i) => caixa(`borda-${i ? 'dir' : 'esq'}`, [0.34, 0.26, W + 0.64], [s * (L / 2 + 0.13), H + 0.07, 0], BORDA)),
  ...[-L / 2 + 1, -L / 6, L / 6, L / 2 - 1].flatMap(x => [1, -1].map(s =>
    caixa(`olhal-${x}-${s}`, [0.05, 0.16, 0.16], [x, H + 0.28, s * (W / 2 + 0.12)], '#3a3f44'))),
  // pontas: chapa externa e reforços
  ...[-1, 1].flatMap((s, i) => [
    caixa(`parede-ponta-${i ? 'dir' : 'esq'}`, [0.08, H - 0.3, W + 0.12], [s * (L / 2 + 0.07), (H + 0.3) / 2, 0], ACO),
    ...[-1.3, 0, 1.3].map(z => caixa(`nervura-ponta-${i}-${z}`, [0.14, H - 0.4, 0.12], [s * (L / 2 + 0.18), H / 2 + 0.1, z], PERFIL)),
    caixa(`cinta-ponta-${i}`, [0.12, 0.12, W + 0.1], [s * (L / 2 + 0.2), 1.4, 0], PERFIL),
  ]),
  ...divisores(),
  // estrado: viga central, longarinas e travessas
  caixa('viga-central', [L - 0.6, 0.45, 0.6], [0, 0.02, 0], CHASSI),
  ...[-1, 1].map((s, i) => caixa(`longarina-${i}`, [L + 0.3, 0.36, 0.24], [0, 0.1, s * (W / 2 - 0.02)], CHASSI)),
  ...Array.from({ length: 7 }, (_, i) => caixa(`travessa-${i}`, [0.2, 0.3, W - 0.2], [-6 + i * 2, 0.08, 0], CHASSI)),
  // truques: travessa, laterais, eixos e rodas
  ...[-1, 1].flatMap(s => {
    const xt = s * X_TRUQUE
    return [
      caixa(`travessa-truque-${s}`, [0.5, 0.3, 3.5], [xt, -0.26, 0], CHASSI),
      ...[-1, 1].map(lz => caixa(`lateral-truque-${s}-${lz}`, [2.7, 0.3, 0.16], [xt, Y_EIXO + 0.05, lz * 1.84], '#26292c')),
      ...[-0.9, 0.9].flatMap(dx => [
        cilindro(`eixo-${s}-${dx}`, 0.07, 3.5, [xt + dx, Y_EIXO, 0], [Math.PI / 2, 0, 0], '#2b2e32'),
        ...[-1, 1].map(lz => cilindro(`roda-${s}-${dx}-${lz}`, R_RODA, 0.14, [xt + dx, Y_EIXO, lz * 1.6], [Math.PI / 2, 0, 0], RODA)),
      ]),
    ]
  }),
  // pontas do estrado: cabeceira e engate
  ...[-1, 1].flatMap(s => [
    caixa(`cabeceira-${s}`, [0.3, 0.45, W - 0.4], [s * (L / 2 + 0.05), -0.05, 0], CHASSI),
    caixa(`engate-${s}`, [0.8, 0.22, 0.3], [s * (L / 2 + 0.55), -0.12, 0], '#26292c'),
  ]),
]
