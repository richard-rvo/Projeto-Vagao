import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import type { PontoEvolucao } from '../dominio/progresso'
import { dataBR, diaMes } from './formatos'

const DIA = 86_400_000
const tempo = (iso: string) => { const [a, m, d] = iso.split('-').map(Number); return Date.UTC(a, m - 1, d) }

/** Largura do elemento, acompanhando o redimensionamento (texto do SVG não pode escalar). */
function useLargura<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [w, setW] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

/** Teto "redondo" do eixo y e o passo dos ticks. */
function escalaY(max: number): { teto: number; passo: number } {
  if (max <= 4) return { teto: Math.max(max, 1), passo: 1 }
  const bruto = max / 4
  const mag = 10 ** Math.floor(Math.log10(bruto))
  const passo = [1, 2, 5, 10].map(k => k * mag).find(p => p >= bruto)!
  return { teto: Math.ceil(max / passo) * passo, passo }
}

/** Escada do acumulado (o valor muda no dia da conclusão e fica até a próxima). */
function escada(pts: { x: number; y: number }[], xFim: number): string {
  return pts.map((p, i) => (i ? `H${p.x}V${p.y}` : `M${p.x},${p.y}`)).join('') + `H${xFim}`
}

/**
 * Evolução: chapas terminadas acumuladas por data de conclusão. Uma série (sem legenda),
 * linha de 2px com lavagem de 10%, valor só na ponta; mira + dica ao passar o mouse.
 */
export function GraficoEvolucao({ pontos, total, rotulo }: { pontos: PontoEvolucao[]; total: number; rotulo: string }) {
  const [ref, largura] = useLargura<HTMLDivElement>()
  const [foco, setFoco] = useState<number | null>(null)
  const ALT = 220
  const M = { e: 40, d: 44, t: 14, b: 26 }

  if (!pontos.length) {
    return <div ref={ref} className="vazio">Nenhuma chapa terminada ainda. A curva aparece quando a primeira chapa for marcada como concluída.</div>
  }

  // a curva parte do zero na véspera da 1ª conclusão (com uma data só, ainda se vê a subida)
  const t0 = tempo(pontos[0].data) - DIA
  const t1 = tempo(pontos.at(-1)!.data)
  const { teto, passo } = escalaY(pontos.at(-1)!.acumulado)
  const w = Math.max(largura - M.e - M.d, 10)
  const h = ALT - M.t - M.b
  const X = (iso: string) => M.e + ((tempo(iso) - t0) / (t1 - t0)) * w
  const base = { x: M.e, y: M.t + h }
  const Y = (v: number) => M.t + h - (v / teto) * h
  const xy = pontos.map(p => ({ x: X(p.data), y: Y(p.acumulado) }))
  const fim = xy.at(-1)!
  const linha = escada([base, ...xy], fim.x)
  const area = `${linha}V${Y(0)}H${base.x}Z`
  const ticksY = Array.from({ length: Math.floor(teto / passo) + 1 }, (_, i) => i * passo)
  // até ~6 datas no eixo, sempre com a primeira e a última
  const cada = Math.max(1, Math.ceil(pontos.length / Math.max(2, Math.floor(w / 70))))
  const ticksX = pontos.filter((_, i) => i % cada === 0 || i === pontos.length - 1)
    .filter((p, i, arr) => i === arr.length - 1 || X(arr.at(-1)!.data) - X(p.data) > 44)

  const mover = (e: PointerEvent<SVGRectElement>) => {
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left + M.e
    let melhor = 0
    xy.forEach((p, i) => { if (Math.abs(p.x - x) < Math.abs(xy[melhor].x - x)) melhor = i })
    setFoco(melhor)
  }
  const f = foco !== null ? pontos[foco] : null

  return (
    <div ref={ref} className="grafico">
      {largura > 0 && (
        <svg width={largura} height={ALT} role="img" aria-label={`${rotulo}: ${pontos.at(-1)!.acumulado} de ${total} chapas terminadas até ${dataBR(pontos.at(-1)!.data)}`}>
          {ticksY.map(v => (
            <g key={v}>
              <line x1={M.e} x2={M.e + w} y1={Y(v)} y2={Y(v)} className="grade" />
              <text x={M.e - 8} y={Y(v)} className="eixo" textAnchor="end" dominantBaseline="middle">{v}</text>
            </g>
          ))}
          {ticksX.map(p => (
            <text key={p.data} x={X(p.data)} y={ALT - 6} className="eixo" textAnchor="middle">{diaMes(p.data)}</text>
          ))}
          <path d={area} className="lavagem" />
          <path d={linha} className="serie" />
          <circle cx={fim.x} cy={fim.y} r={5} className="ponta" />
          <text x={fim.x + 9} y={fim.y} className="valor" dominantBaseline="middle">{pontos.at(-1)!.acumulado}</text>
          {f && (
            <g pointerEvents="none">
              <line x1={xy[foco!].x} x2={xy[foco!].x} y1={M.t} y2={M.t + h} className="mira" />
              <circle cx={xy[foco!].x} cy={xy[foco!].y} r={5} className="ponta" />
            </g>
          )}
          <rect x={M.e} y={M.t} width={w} height={h} fill="transparent" onPointerMove={mover} onPointerLeave={() => setFoco(null)} />
        </svg>
      )}
      {f && (
        <div className="dica-grafico" style={{ left: Math.min(xy[foco!].x + 12, largura - 170), top: 8 }}>
          <b>{f.acumulado}</b> <span className="mu">de {total} terminadas</span>
          <div className="mu">{dataBR(f.data)} · +{f.noDia} no dia</div>
        </div>
      )}
      <details className="tabela-dados">
        <summary>Ver dados</summary>
        <table>
          <thead><tr><th>Data</th><th>No dia</th><th>Acumulado</th></tr></thead>
          <tbody>{pontos.map(p => <tr key={p.data}><td>{dataBR(p.data)}</td><td>{p.noDia}</td><td>{p.acumulado}</td></tr>)}</tbody>
        </table>
      </details>
    </div>
  )
}

/** Mini curva do acumulado (cartão de seção). Sem eixos; o número fica no cartão. */
export function Sparkline({ pontos }: { pontos: PontoEvolucao[] }) {
  const W = 120, H = 32
  if (pontos.length === 0) return <svg className="spark" viewBox={`0 0 ${W} ${H}`} aria-hidden><line x1={0} x2={W} y1={H - 1} y2={H - 1} className="grade" /></svg>
  const t0 = tempo(pontos[0].data)
  const t1 = Math.max(tempo(pontos.at(-1)!.data), t0 + DIA)
  const max = pontos.at(-1)!.acumulado
  const xy = pontos.map(p => ({ x: 2 + ((tempo(p.data) - t0) / (t1 - t0)) * (W - 8), y: H - 2 - (p.acumulado / max) * (H - 6) }))
  // uma data só: sobe do zero na ponta direita, sem virar um traço vertical na borda
  if (xy.length === 1) { xy[0].x = W - 6; xy.unshift({ x: 2, y: H - 2 }) }
  const d = escada(xy, xy.at(-1)!.x)
  return (
    <svg className="spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
      <path d={d} className="serie" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
