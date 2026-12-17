import { useMarcas } from '../../app/store'
import { FASES, META, chapasDaFase, projecao } from '../../dados/cronograma'
import { progresso } from '../../dominio/progresso'
import { diasUteis } from '../../dominio/avanco'
import { diaMes, pctBR, plural } from '../formatos'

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
      <h2>Timeline de avanço</h2>
      <ol className="fases">
        {linhas.map(({ fase: f, inicio: real, realAte, projDe, fim }) => {
          const p = progresso(chapasDaFase(f), marcas)
          const ponta = (projDe && fim ? fim : realAte) ?? f.fim
          // pacote estreito: duração e datas saem à esquerda da barra, não dentro dela
          const curta = (Date.parse(f.fim) - Date.parse(f.inicio) + DIA) / total < 0.22
          return (
            <li key={f.id}>
              <span className="fase">
                <b>{f.id}</b> {f.nome}
              </span>
              <span className="trilho">
                {marcaHoje && <i className="hoje" style={{ left: marcaHoje }} title="Hoje" />}
                <span className={'publicado' + (curta ? ' curta' : '')} style={trecho(f.inicio, f.fim)}>
                  <span className="marco"><b>{plural(diasUteis(f.inicio, f.fim).length, 'dia', 'dias')}</b> · {diaMes(f.inicio)}–{diaMes(f.fim)}</span>
                </span>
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
