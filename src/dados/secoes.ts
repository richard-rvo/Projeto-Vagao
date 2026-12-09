import type { Secao, SubSecao } from '../dominio/tipos'
import { CARRO, PISO_INCLINACAO, yRampa } from './estrutura'

/*
 * Matrizes das 9 seções acompanhadas. Origem de cada matriz: canto superior esquerdo,
 * como no desenho. Quantidades conferidas com docs/referencias/lista-chapas.csv
 * (teste em secoes.test.ts); arranjo lido dos rótulos do PDF
 * (scripts/rotulos-por-regiao.mjs). Lados: grade lida do recorte das pontas no desenho
 * (ver spec, seção 12).
 *
 * Sistema local da seção: x = ao longo das colunas, y = para cima (linhas descem em -y),
 * z = normal para fora. `transform` posiciona o canto superior esquerdo no sistema do
 * carro (x = comprimento, y = cima, z = largura, frente em +z) e gira (Euler XYZ, rad).
 * Largura de uma linha = celula.larg × maior nº de colunas da seção; linhas mais curtas
 * esticam suas células para ocupar a mesma largura.
 */

const R = (modelo: number, n: number): string[] => Array(n).fill(`P${modelo}`)
const linha = (...partes: (string | null | (string | null)[])[]): (string | null)[] => partes.flat()
const nulos = (n: number): null[] => Array(n).fill(null)

const { comprimento: L, largura: W, altura: H } = CARRO
const MOD = L / 3 // largura de um módulo da frente
const Y_COMPORTA = 1.25 // topo da comporta; galeria vai de 1.25 até H

const sub = (id: string | null, nome: string, matriz: (string | null)[][], offset?: [number, number, number]): SubSecao =>
  offset ? { id, nome, matriz, offset } : { id, nome, matriz }

const GALERIAS: [(string | null)[], (string | null)[]][] = [
  [linha(R(852, 1), R(851, 11)), linha(R(841, 1), R(840, 11))],
  [linha(R(851, 5), R(854, 1), R(851, 5)), linha(R(840, 5), R(841, 2), R(840, 5))],
  [linha(R(851, 11), R(853, 1)), linha(R(840, 11), R(841, 1))],
]
const COMPORTAS: (string | null)[][] = [
  linha(R(832, 1), R(831, 11)),
  linha(R(831, 5), R(834, 1), R(835, 1), R(831, 5)),
  linha(R(831, 11), R(832, 1)),
]

const n2 = (i: number) => String(i + 1).padStart(2, '0')

const comportas: Secao[] = COMPORTAS.map((m, i) => ({
  id: `COMPORTA-${n2(i)}`, nome: `Comporta ${n2(i)}`, grupo: 'frente', acao: 'troca',
  celula: { larg: MOD / 12, alt: Y_COMPORTA - 0.35 },
  transform: { pos: [-L / 2 + i * MOD, Y_COMPORTA, W / 2], rot: [0, 0, 0] },
  sub: [sub(null, `Comporta ${n2(i)}`, [m])],
}))

const ALT_GAL = (H - Y_COMPORTA) / 2
const galerias: Secao[] = GALERIAS.map(([sup, inf], i) => ({
  id: `GALERIA-${n2(i)}`, nome: `Galeria ${n2(i)}`, grupo: 'frente', acao: 'troca',
  celula: { larg: MOD / 12, alt: ALT_GAL },
  transform: { pos: [-L / 2 + i * MOD, H, W / 2], rot: [0, 0, 0] },
  sub: [sub('SUP', 'Superior', [sup]), sub('INF', 'Inferior', [inf], [0, -ALT_GAL, 0])],
}))

export { PISO_INCLINACAO, yRampa }
const { yAlto, zAlto, yBaixo, zBaixo } = PISO_INCLINACAO
const COMP_RAMPA = Math.hypot(yAlto - yBaixo, zBaixo - zAlto)
const ANG_PISO = -Math.atan2(zBaixo - zAlto, yAlto - yBaixo) // gira o "para cima" local para a rampa

/*
 * Pontas (lido do desenho): parede acima da rampa, 12 colunas. Tampa P857 ×2 no topo; em
 * cada coluna, pilha de chapas retas (816 = 1 faixa, 823 = ½ faixa) e a chapa de corte até a
 * rampa. A pilha cresce ½ faixa a cada 2 colunas, da traseira para a frente, e a rampa desce
 * ¼ de faixa por coluna — por isso as chapas de corte têm só 2 formatos, que se alternam.
 * a = 817|819, b = 821|822 (corte), tras = 828|829, frente = 818|820 (cantos).
 */
const TAMPA = 0.08
const FAIXA = (yAlto - yBaixo) / 3
const pilhasLado = (a: number, b: number, tras: number, frente: number): number[][] => [
  [tras], [a], [823, b], [823, a], [816, b], [816, a],
  [816, 823, b], [816, 823, a], [816, 816, b], [816, 816, a], [816, 816, 823, b], [816, 816, 823, frente],
]
const matrizLado = (pilhas: number[][]): (string | null)[][] => [
  linha(R(857, 2)),
  ...[0, 1, 2, 3].map(i => pilhas.map(p => (p[i] !== undefined ? `P${p[i]}` : null))),
]
const FOLGA = 0.03 // a chapa da ponta termina sobre a chapa do piso
const corteLado = (zInicio: number, zFim: number): [number, number] => [yRampa(zInicio) + FOLGA - H, yRampa(zFim) + FOLGA - H]
const ALTURAS_LADO = { P857: TAMPA, P816: FAIXA, P823: FAIXA / 2 }
// Vistas de dentro do carro (normal para o centro). ESQ: x local vai da frente para trás.
const lados: Secao[] = [
  { id: 'LADO-ESQ', nome: 'Lado esquerdo', grupo: 'lados', acao: 'troca',
    celula: { larg: W / 12, alt: FAIXA },
    transform: { pos: [-L / 2, H, W / 2], rot: [0, Math.PI / 2, 0] },
    parede: { alturas: ALTURAS_LADO, corte: corteLado(W / 2, -W / 2) },
    sub: [sub(null, 'Lado esquerdo', matrizLado(pilhasLado(817, 821, 828, 818).reverse()))] },
  { id: 'LADO-DIR', nome: 'Lado direito', grupo: 'lados', acao: 'troca',
    celula: { larg: W / 12, alt: FAIXA },
    transform: { pos: [L / 2, H, -W / 2], rot: [0, -Math.PI / 2, 0] },
    parede: { alturas: ALTURAS_LADO, corte: corteLado(-W / 2, W / 2) },
    sub: [sub(null, 'Lado direito', matrizLado(pilhasLado(819, 822, 829, 820)))] },
]

// Piso: borda superior 814/815 + 4 fileiras completas de 40 + fileira de baixo, com vão
// de 2 colunas sob a sapata (856, estrutural) de cada divisor.
export const COLUNAS_PISO = 40
export const VAOS_DIVISOR = [12, 26] // 1ª coluna (0-based) de cada vão na última fileira
const fileiraPiso = () => linha(R(808, 2), R(826, 16), R(810, 4), R(826, 16), R(808, 2))

const piso: Secao = {
  id: 'PISO', nome: 'Piso inclinado', grupo: 'piso', acao: 'reparo',
  celula: { larg: L / COLUNAS_PISO, alt: COMP_RAMPA / 6 },
  transform: { pos: [-L / 2, yAlto, zAlto], rot: [ANG_PISO, 0, 0] },
  sub: [sub(null, 'Piso inclinado', [
    linha(R(814, 8), R(815, 2), R(814, 8)),
    fileiraPiso(), fileiraPiso(), fileiraPiso(), fileiraPiso(),
    linha(R(809, 2), R(827, 10), nulos(2), R(827, 4), R(811, 4), R(827, 4), nulos(2), R(827, 10), R(809, 2)),
  ])],
}

export const SECOES: Secao[] = [...comportas, ...galerias, ...lados, piso]
