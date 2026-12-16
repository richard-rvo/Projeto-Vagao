import { CARRO, yRampa } from '../../dados/estrutura'

/*
 * Simulação (determinística, por semente) da carga de coque incandescente e do apagamento.
 * Cada pedaço tem um lugar de repouso dentro da caçamba; a queda é um arco balístico que
 * sai da boca da guia (que corre ao longo do carro) e termina exatamente nesse lugar.
 * O resfriamento começa pela superfície e desce pela pilha, como a água percolando.
 */

export const G = 9.8
const { comprimento: L, largura: W, altura: H } = CARRO

/** Guia de coque: boca sobre a parede do fundo, despejando para a frente (+z). */
export const GUIA = { y: 4.3, z: -W / 2 - 0.15, velocidade: 1.9, x0: -L / 2 - 1.2 }
export const xGuia = (t: number) => GUIA.x0 + GUIA.velocidade * t

const PASSO_XZ = 0.27
const PASSO_Y = 0.24
const RAIO = 0.13 // meia altura típica de um pedaço, acima da chapa do piso
const DIVISORES_X = [13, 27].map(c => -L / 2 + c * (L / 40))

export function rng(semente: number) {
  let a = semente >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Altura da superfície do coque: monte suave no meio, ondulado pelas passadas da guia. */
export function superficie(x: number, z: number): number {
  const monte = 2.24 + 0.2 * (1 - (z / (W / 2)) ** 2)
  const ondas = 0.07 * Math.sin(x * 1.7) + 0.04 * Math.sin(x * 4.3 + z * 2.1)
  return Math.min(H - 0.02, Math.max(yRampa(z) + 0.28, monte + ondas))
}

/** Espaço ocupado por divisor/sapata (não recebe coque). */
function noDivisor(x: number, y: number, z: number): boolean {
  const zf = W / 2 - 0.04
  return DIVISORES_X.some(xd =>
    (Math.abs(x - xd) < 0.24 && z > zf - 1.85 && y < 1.85) ||
    (Math.abs(x - xd) < 0.5 && z > zf - 1.5 && y < yRampa(z) + 0.6))
}

export interface Carga {
  n: number
  /** lugar de repouso (x, y, z) */
  alvo: Float32Array
  /** ponto de saída na boca da guia */
  origem: Float32Array
  /** velocidade inicial (x, y, z) */
  vel: Float32Array
  /** instante de saída e duração do voo */
  saida: Float32Array
  voo: Float32Array
  /** rotação final (Euler) e velocidade angular */
  rot: Float32Array
  giro: Float32Array
  escala: Float32Array
  /** calor inicial (0..1) e variação de cor */
  calor0: Float32Array
  variacao: Float32Array
  /** profundidade abaixo da superfície e início/duração do resfriamento */
  profundidade: Float32Array
  inicioFrio: Float32Array
  duracaoFrio: Float32Array
  /** fim da carga e do apagamento (s) */
  duracaoCarga: number
  duracaoApagamento: number
}

export function gerarCarga(semente = 1): Carga {
  const r = rng(semente)
  const j = (a: number) => (r() * 2 - 1) * a
  const lugares: { x: number; y: number; z: number; prof: number }[] = []
  for (let x = -L / 2 + 0.17; x < L / 2 - 0.12; x += PASSO_XZ)
    for (let z = -W / 2 + 0.17; z < W / 2 - 0.12; z += PASSO_XZ) {
      const topo = superficie(x, z)
      for (let y = yRampa(z) + 0.03 + RAIO; y <= topo; y += PASSO_Y) {
        const p = { x: x + j(0.07), y: Math.min(y + j(0.05), topo), z: z + j(0.07), prof: 0 }
        p.prof = topo - p.y
        if (!noDivisor(p.x, p.y, p.z)) lugares.push(p)
      }
    }

  const n = lugares.length
  const f = (k = 1) => new Float32Array(n * k)
  const c: Carga = {
    n, alvo: f(3), origem: f(3), vel: f(3), saida: f(), voo: f(), rot: f(3), giro: f(3), escala: f(3),
    calor0: f(), variacao: f(), profundidade: f(), inicioFrio: f(), duracaoFrio: f(),
    duracaoCarga: 0, duracaoApagamento: 0,
  }
  let fimCarga = 0
  let fimFrio = 0
  lugares.forEach((p, i) => {
    const i3 = i * 3
    c.alvo.set([p.x, p.y, p.z], i3)
    // voo: sai com leve impulso para cima e cai sob gravidade até o lugar
    const vy = 0.4 + r() * 0.8
    const oy = GUIA.y + j(0.12)
    const voo = (vy + Math.sqrt(vy * vy + 2 * G * (oy - p.y))) / G
    // chega quando a guia já passou por ali; camadas de baixo antes das de cima
    const chegada = (p.x - GUIA.x0) / GUIA.velocidade + 0.6 + 1.5 * ((p.y - yRampa(p.z)) / 2.2) + r() * 0.25
    const saida = chegada - voo
    const ox = xGuia(saida) + j(0.35)
    const oz = GUIA.z + j(0.12)
    c.origem.set([ox, oy, oz], i3)
    c.vel.set([(p.x - ox) / voo, vy, (p.z - oz) / voo], i3)
    c.saida[i] = saida
    c.voo[i] = voo
    c.rot.set([r() * 6.28, r() * 6.28, r() * 6.28], i3)
    c.giro.set([j(7), j(7), j(7)], i3)
    const s = 0.85 + r() * 0.45
    c.escala.set([s * (0.8 + r() * 0.4), s * (0.75 + r() * 0.35), s * (0.8 + r() * 0.4)], i3)
    c.calor0[i] = 0.62 + r() * 0.33
    c.variacao[i] = r()
    c.profundidade[i] = p.prof
    // a água atinge a superfície primeiro e desce pela pilha
    c.inicioFrio[i] = 1 + p.prof * 2.4 + r() * 1.8 + 0.4 * Math.sin(p.x * 0.8)
    c.duracaoFrio[i] = 2.8 + r() * 2
    fimCarga = Math.max(fimCarga, chegada)
    fimFrio = Math.max(fimFrio, c.inicioFrio[i] + c.duracaoFrio[i])
  })
  c.duracaoCarga = fimCarga + 0.3
  c.duracaoApagamento = fimFrio + 1.5 // o vapor ainda sobe depois que tudo apagou
  return c
}

/** Avanço do relógio num quadro: encher e apagar andam no dobro da velocidade. */
export const passo = (dt: number, andando: boolean) => Math.min(dt, 0.05) * (andando ? 2 : 1)

/** Período em que a água cai (s, desde o início do apagamento). */
export const AGUA = { inicio: 0.2, fim: (c: Carga) => c.duracaoApagamento - 2.6 }

export type EstadoPedaco = 'oculto' | 'voando' | 'pousado'

/** Posição do pedaço i no instante t da carga. Devolve o estado. */
export function posicaoEm(c: Carga, i: number, t: number, out: { x: number; y: number; z: number }): EstadoPedaco {
  const i3 = i * 3
  const u = t - c.saida[i]
  if (u < 0) return 'oculto'
  if (u >= c.voo[i]) {
    out.x = c.alvo[i3]; out.y = c.alvo[i3 + 1]; out.z = c.alvo[i3 + 2]
    return 'pousado'
  }
  out.x = c.origem[i3] + c.vel[i3] * u
  out.y = c.origem[i3 + 1] + c.vel[i3 + 1] * u - 0.5 * G * u * u
  out.z = c.origem[i3 + 2] + c.vel[i3 + 2] * u
  return 'voando'
}

const suave = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return k * k * (3 - 2 * k)
}

/** Calor do pedaço i no instante t do apagamento (t < 0: antes da água). */
export function calorEm(c: Carga, i: number, t: number): number {
  return c.calor0[i] * (1 - suave(c.inicioFrio[i], c.inicioFrio[i] + c.duracaoFrio[i], t))
}
