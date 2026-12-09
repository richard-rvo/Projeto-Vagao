import type { Secao, SubSecao } from '../dominio/tipos'
import { CARRO } from './estrutura'

/*
 * Matrizes das 9 seções acompanhadas. Origem de cada matriz: canto superior esquerdo,
 * como no desenho. Quantidades conferidas com docs/referencias/lista-chapas.csv
 * (teste em secoes.test.ts); arranjo lido dos rótulos do PDF
 * (scripts/rotulos-por-regiao.mjs). Lados: arranjo aproximado (o desenho explodido
 * não permite ler a grade exata das pontas).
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

// Pontas: 4 × 8. a = 817|819, b = 821|822, c = 818|820, d = 828|829
const lado = (a: number, b: number, c: number, d: number): (string | null)[][] => [
  linha(R(857, 1), R(823, 6), R(857, 1)),
  linha(R(a, 1), R(816, 6), R(d, 1)),
  linha(R(b, 1), R(816, 6), R(c, 1)),
  linha(R(a, 1), R(b, 1), R(a, 1), R(b, 1), R(a, 1), R(b, 1), R(a, 1), R(b, 1)),
]
const ALT_LADO = H - 0.3
const lados: Secao[] = [
  { id: 'LADO-ESQ', nome: 'Lado esquerdo', grupo: 'lados', acao: 'troca',
    celula: { larg: W / 8, alt: ALT_LADO / 4 },
    transform: { pos: [-L / 2, H, -W / 2], rot: [0, -Math.PI / 2, 0] },
    sub: [sub(null, 'Lado esquerdo', lado(817, 821, 818, 828))] },
  { id: 'LADO-DIR', nome: 'Lado direito', grupo: 'lados', acao: 'troca',
    celula: { larg: W / 8, alt: ALT_LADO / 4 },
    transform: { pos: [L / 2, H, W / 2], rot: [0, Math.PI / 2, 0] },
    sub: [sub(null, 'Lado direito', lado(819, 822, 820, 829))] },
]

// Piso: borda superior 814/815 + 4 fileiras de 40 (vãos dos divisores em C11 e C30)
// + fileira de baixo (vão central da peça 856, não acompanhada).
const fileiraPiso = (): (string | null)[] => {
  const f = linha(R(808, 2), R(826, 16), R(810, 4), R(826, 16), R(808, 2))
  f[10] = null
  f[29] = null
  return f
}
export const PISO_INCLINACAO = { yAlto: 1.45, zAlto: -W / 2 + 0.05, yBaixo: 0.35, zBaixo: W / 2 - 0.1 }
const { yAlto, zAlto, yBaixo, zBaixo } = PISO_INCLINACAO
const COMP_RAMPA = Math.hypot(yAlto - yBaixo, zBaixo - zAlto)
const ANG_PISO = -Math.atan2(zBaixo - zAlto, yAlto - yBaixo) // gira o "para cima" local para a rampa

const piso: Secao = {
  id: 'PISO', nome: 'Piso inclinado', grupo: 'piso', acao: 'reparo',
  celula: { larg: L / 40, alt: COMP_RAMPA / 6 },
  transform: { pos: [-L / 2, yAlto, zAlto], rot: [ANG_PISO, 0, 0] },
  sub: [sub(null, 'Piso inclinado', [
    linha(R(814, 8), R(815, 2), R(814, 8)),
    fileiraPiso(), fileiraPiso(), fileiraPiso(), fileiraPiso(),
    linha(R(809, 2), R(827, 4), R(811, 4), R(827, 6), nulos(4), R(827, 18), R(809, 2)),
  ])],
}

export const SECOES: Secao[] = [...comportas, ...galerias, ...lados, piso]
