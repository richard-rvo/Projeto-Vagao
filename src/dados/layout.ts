import { idChapa } from '../dominio/chapas'
import type { Secao } from '../dominio/tipos'

export interface CelulaLayout {
  id: string
  modelo: string
  /** centro da chapa no sistema local da seção */
  pos: [number, number, number]
  larg: number
  alt: number
  /** contorno (relativo a `pos`) quando a chapa não é retangular */
  contorno?: [number, number][]
}

const maxColunas = (s: Secao) => Math.max(...s.sub.flatMap(sb => sb.matriz.map(l => l.length)))

/** Posição local (canto superior esquerdo = origem, linhas descendo em -y) de cada chapa da seção. */
export function layoutSecao(s: Secao): CelulaLayout[] {
  return s.parede ? layoutParede(s, s.parede) : layoutGrade(s)
}

function layoutGrade(s: Secao): CelulaLayout[] {
  const largura = s.celula.larg * maxColunas(s)
  const out: CelulaLayout[] = []
  for (const sb of s.sub) {
    const [ox, oy, oz] = sb.offset ?? [0, 0, 0]
    sb.matriz.forEach((linha, l) => {
      const larg = largura / linha.length
      linha.forEach((modelo, c) => {
        if (!modelo) return
        out.push({ id: idChapa(s.id, sb.id, l + 1, c + 1), modelo, larg, alt: s.celula.alt,
          pos: [ox + (c + 0.5) * larg, oy - (l + 0.5) * s.celula.alt, oz] })
      })
    })
  }
  return out
}

function layoutParede(s: Secao, p: NonNullable<Secao['parede']>): CelulaLayout[] {
  const cols = maxColunas(s)
  const w = s.celula.larg
  const largura = w * cols
  const yCorte = (x: number) => p.corte[0] + ((p.corte[1] - p.corte[0]) * x) / largura
  const altura = (m: string) => p.alturas[m] ?? s.celula.alt
  const out: CelulaLayout[] = []
  for (const sb of s.sub) {
    let topo = 0
    let l = 0
    // faixas de largura total no topo
    for (; l < sb.matriz.length && sb.matriz[l].length < cols; l++) {
      const linha = sb.matriz[l]
      const larg = largura / linha.length
      const h = Math.max(...linha.map(m => (m ? altura(m) : 0)))
      linha.forEach((m, c) => {
        if (m) out.push({ id: idChapa(s.id, sb.id, l + 1, c + 1), modelo: m, larg, alt: h, pos: [(c + 0.5) * larg, topo - h / 2, 0] })
      })
      topo -= h
    }
    // pilhas por coluna; a última chapa de cada coluna é cortada pela linha
    for (let c = 0; c < cols; c++) {
      const pecas = sb.matriz.slice(l).flatMap((linha, i) => (linha[c] ? [{ m: linha[c]!, l: l + i }] : []))
      let y = topo
      pecas.forEach(({ m, l: li }, i) => {
        const id = idChapa(s.id, sb.id, li + 1, c + 1)
        const x0 = c * w
        const x1 = x0 + w
        if (i < pecas.length - 1) {
          const h = altura(m)
          out.push({ id, modelo: m, larg: w, alt: h, pos: [x0 + w / 2, y - h / 2, 0] })
          y -= h
          return
        }
        const b0 = yCorte(x0)
        const b1 = yCorte(x1)
        const base = Math.min(b0, b1)
        const cx = x0 + w / 2
        const cy = (y + base) / 2
        out.push({ id, modelo: m, larg: w, alt: y - base, pos: [cx, cy, 0],
          contorno: [[x0 - cx, b0 - cy], [x1 - cx, b1 - cy], [x1 - cx, y - cy], [x0 - cx, y - cy]] })
      })
    }
  }
  return out
}

/** Retângulo envolvente da seção no sistema local. */
export function limites(s: Secao): { x0: number; x1: number; y0: number; y1: number } {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
  for (const c of layoutSecao(s)) {
    const pts = c.contorno ?? [[-c.larg / 2, -c.alt / 2], [c.larg / 2, c.alt / 2]]
    for (const [dx, dy] of pts) {
      x0 = Math.min(x0, c.pos[0] + dx); x1 = Math.max(x1, c.pos[0] + dx)
      y0 = Math.min(y0, c.pos[1] + dy); y1 = Math.max(y1, c.pos[1] + dy)
    }
  }
  return { x0, x1, y0, y1 }
}
