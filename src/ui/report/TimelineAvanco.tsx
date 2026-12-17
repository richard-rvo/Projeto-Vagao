import { useMarcas } from '../../app/store'
import { FASES, chapasDaFase, projecao } from '../../dados/cronograma'
import { progresso } from '../../dominio/progresso'
import { antecipacao, diaMes, pctBR } from '../formatos'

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
  const marcaHoje = hoje >= inicio && hoje <= datas.at(-1)! ? pct(Date.parse(hoje) - Date.parse(inicio) + DIA / 2) : null
  return (
    <section aria-label="Timeline de avanço">
      <h2>Timeline de avanço <small>barra clara: previsto · escura: realizado · tracejada: projeção</small></h2>
      <ol className="fases">
        {linhas.map(({ fase: f, inicio: real, realAte, projDe, fim, antes }) => {
          const p = progresso(chapasDaFase(f), marcas)
          return (
            <li key={f.id}>
              <span className="fase">
                <b>{f.id}</b> {f.nome}
                <small>previsto {diaMes(f.inicio)} a {diaMes(f.fim)}</small>
                {real && <small className="real">
                  {realAte ? `realizado ${diaMes(real)} a ${diaMes(realAte)}` : 'projeção'}
                  {projDe && fim ? ` · projeção até ${diaMes(fim)}` : ''} · {antecipacao(antes!)}
                </small>}
              </span>
              <span className="trilho">
                {marcaHoje && <i className="hoje" style={{ left: marcaHoje }} title="Hoje" />}
                <span className="publicado" style={trecho(f.inicio, f.fim)} />
                {real && realAte && <span className="real" style={trecho(real, realAte)} />}
                {projDe && fim && <span className="proj" style={trecho(projDe, fim)} />}
              </span>
              <span className="feito">{pctBR((p.concluidas / p.total) * 100)}</span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
