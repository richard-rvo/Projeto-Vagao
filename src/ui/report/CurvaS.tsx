import type { LinhaDia } from '../../dominio/avanco'
import { diaMes, pctBR } from '../formatos'

const W = 640, H = 260, E = 56, D = 12, T = 16, B = 28

export function CurvaS({ dias, hoje }: { dias: LinhaDia[]; hoje: string }) {
  const x = (i: number) => E + (dias.length === 1 ? (W - E - D) / 2 : (i * (W - E - D)) / (dias.length - 1))
  const y = (p: number) => T + (H - T - B) * (1 - p / 100)
  const linha = (v: (number | null)[]) => v.map((p, i) => (p === null ? '' : `${i && v[i - 1] !== null ? 'L' : 'M'}${x(i)},${y(p)}`)).join('')
  const iHoje = dias.findLastIndex(d => d.dia <= hoje)
  const atual = dias[iHoje]?.realPct
  const passo = Math.ceil(dias.length / 6)
  return (
    <section>
      <h2>Curva S <small>% acumulado</small></h2>
      <svg className="curva" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Curva S: previsto e real acumulados">
        {[0, 25, 50, 75, 100].map(p => (
          <g key={p}>
            <line className="grade" x1={E} x2={W - D} y1={y(p)} y2={y(p)} />
            <text x={E - 8} y={y(p) + 4} textAnchor="end">{p}%</text>
          </g>
        ))}
        {dias.map((d, i) => i % passo === 0 && <text key={d.dia} x={x(i)} y={H - 6} textAnchor={x(i) > W - 30 ? 'end' : 'middle'}>{diaMes(d.dia)}</text>)}
        {iHoje >= 0 && <line className="linha-hoje" x1={x(iHoje)} x2={x(iHoje)} y1={T} y2={H - B} />}
        <path className="previsto" d={linha(dias.map(d => d.previstoPct))} />
        <path className="real" d={linha(dias.map(d => d.realPct))} />
        {atual != null && (
          <>
            <circle className="ponto" cx={x(iHoje)} cy={y(atual)} r="4" />
            <text className="valor" x={x(iHoje) + (iHoje > dias.length * 0.8 ? -8 : 8)} y={y(atual) - 8} textAnchor={iHoje > dias.length * 0.8 ? 'end' : 'start'}>{pctBR(atual)}</text>
          </>
        )}
      </svg>
      <p className="legenda">{dias.some(d => d.previstoPct !== null) && <span><i className="traco previsto" />Previsto</span>}<span><i className="traco real" />Real</span><span><i className="traco linha-hoje" />Hoje</span></p>
    </section>
  )
}
