import { useMarcas } from '../../app/store'
import { FASES, META, chapasDaFase, projecao } from '../../dados/cronograma'
import { progresso } from '../../dominio/progresso'
import { diaMes, pctBR } from '../formatos'

const DIA = 86_400_000

/** Por pacote: o previsto (linha de base) e, embaixo, o realizado e a projeção do que falta. */
export function TimelineAvanco({ vagaoId, hoje }: { vagaoId: string; hoje: string }) {
  const marcas = useMarcas(vagaoId)
  const fases = FASES.filter(f => f.vagaoId === vagaoId)
  const linhas = projecao(vagaoId, marcas, hoje).map((p, i) => ({ fase: fases[i], ...p }))
  const datas = [...fases.flatMap(f => [f.inicio, f.fim]), ...linhas.flatMap(l => [l.inicio, l.realAte, l.fim].filter(d => d !== null))].sort()
  const inicio = datas[0]
  const total = Date.parse(datas.at(-1)!) - Date.parse(inicio) + DIA
  const pct = (ms: number) => `${(ms / total) * 100}%`
  const trecho = (de: string, ate: string) => ({ left: pct(Date.parse(de) - Date.parse(inicio)), width: pct(Date.parse(ate) - Date.parse(de) + DIA) })
  // referencial de datas: um marcador por semana (segundas), ou mais seguidos se o período for curto
  const fimMs = Date.parse(datas.at(-1)!)
  const passo = [1, 2, 7].find(p => total / DIA / p <= 9) ?? 7
  const primeiro = Date.parse(inicio) + (passo === 7 ? ((8 - new Date(inicio + 'T00:00:00Z').getUTCDay()) % 7) * DIA : 0)
  const marcadores: { dia: string; esq: string }[] = []
  for (let t = primeiro; t <= fimMs; t += passo * DIA) marcadores.push({ dia: new Date(t).toISOString().slice(0, 10), esq: pct(t - Date.parse(inicio)) })
  const marcaHoje = hoje >= inicio && hoje <= datas.at(-1)! ? pct(Date.parse(hoje) - Date.parse(inicio) + DIA / 2) : null
  return (
    <section aria-label="Timeline de avanço">
      <h2>Timeline de avanço</h2>
      <ol className="fases">
        <li className="eixo" aria-hidden>
          <span />
          <span className="escala">{marcadores.map(m => <span key={m.dia} style={{ left: m.esq }}>{diaMes(m.dia)}</span>)}</span>
        </li>
        {linhas.map(({ fase: f, inicio: real, realAte, projDe, fim }) => {
          const p = progresso(chapasDaFase(f), marcas)
          const ponta = (projDe && fim ? fim : realAte) ?? f.fim
          return (
            <li key={f.id}>
              <span className="fase">
                <b>{f.id}</b> {f.nome}
                <small>previsto {diaMes(f.inicio)} a {diaMes(f.fim)}</small>
              </span>
              <span className="trilho">
                {marcadores.map(m => <i key={m.dia} className="dia" style={{ left: m.esq }} />)}
                {marcaHoje && <i className="hoje" style={{ left: marcaHoje }} title="Hoje" />}
                <span className="publicado" style={trecho(f.inicio, f.fim)} />
                {real && realAte && <span className="real" style={trecho(real, realAte)} />}
                {projDe && fim && <span className="proj" style={trecho(projDe, fim)} />}
                <span className={'feito' + (realAte || projDe ? '' : ' previsto')} style={{ left: `calc(${trecho(ponta, ponta).left} + ${trecho(ponta, ponta).width} + 6px)` }}>{pctBR((p.concluidas / p.total) * 100)}</span>
              </span>
            </li>
          )
        })}
      </ol>
      <ul className="legenda" aria-label="Legenda">
        <li><i className="publicado" /> Previsto (cronograma publicado)</li>
        <li><i className="real" /> Realizado</li>
        <li><i className="proj" /> Projeção a {META} chapas por dia útil</li>
      </ul>
    </section>
  )
}
