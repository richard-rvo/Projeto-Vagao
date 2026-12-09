// Apoio para montar as matrizes de src/dados/secoes.ts (não roda no app).
// Uso: node scripts/rotulos-por-regiao.mjs docs/referencias/rotulos-desenho.json
// Coordenadas em pt do PDF (origem inferior-esquerda, página 1191x842).
import { readFileSync } from 'node:fs'

const rot = JSON.parse(readFileSync(process.argv[2], 'utf8'))
  .filter(([t]) => /^8\d\d$/.test(t)).map(([t, x, y]) => ({ t, x, y }))

const REGIOES = {
  topo: r => r.y > 540 && r.x > 280 && r.x < 800,
  esquerda: r => r.x < 300 && r.y > 300 && r.y < 450,
  direita: r => r.x > 760 && r.y > 455 && r.y < 610,
  inferior: r => r.y < 383 && r.x > 390,
  piso: r => r.x > 280 && r.x < 830 && r.y > 383 && r.y < 600,
}

// Agrupa em fileiras: projeta na normal da direção (ang graus) e corta onde o salto > gap.
function fileiras(lista, ang, gap) {
  const a = (ang * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a)
  const p = lista.map(r => ({ ...r, s: r.x * ux + r.y * uy, n: -r.x * uy + r.y * ux })).sort((a, b) => b.n - a.n)
  const out = []
  for (const r of p) {
    const f = out.at(-1)
    if (f && Math.abs(f.at(-1).n - r.n) < gap) f.push(r); else out.push([r])
  }
  return out.map(f => f.sort((a, b) => a.s - b.s))
}

const [, , , regiao = 'todas', ang = '0', gap = '4'] = process.argv
for (const [nome, f] of Object.entries(REGIOES)) {
  if (regiao !== 'todas' && regiao !== nome) continue
  console.log(`\n== ${nome} (ângulo ${ang}°, gap ${gap})`)
  fileiras(rot.filter(f), Number(ang), Number(gap)).forEach((l, i) =>
    console.log(String(i + 1).padStart(2), `(${l.length})`, l.map(r => r.t).join(' ')))
}
