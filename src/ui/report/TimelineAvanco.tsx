import { useMarcas } from '../../app/store'
import { FASES, chapasDaFase } from '../../dados/cronograma'
import { progresso } from '../../dominio/progresso'
import { diaMes, pctBR } from '../formatos'

/** Uma barra por fase do vagão, na escala de datas dele, preenchida pelo % concluído. */
export function TimelineAvanco({ vagaoId, hoje }: { vagaoId: string; hoje: string }) {
  const marcas = useMarcas(vagaoId)
  const fases = FASES.filter(f => f.vagaoId === vagaoId)
  const inicio = fases[0].inicio
  const fim = fases[fases.length - 1].fim
  const DIA = 86_400_000
  const total = Date.parse(fim) - Date.parse(inicio) + DIA
  const pct = (ms: number) => `${(ms / total) * 100}%`
  const marcaHoje = hoje >= inicio && hoje <= fim ? pct(Date.parse(hoje) - Date.parse(inicio) + DIA / 2) : null
  return (
    <section aria-label="Timeline de avanço">
      <h2>Timeline de avanço</h2>
      <ol className="fases">
        {fases.map(f => {
          const p = progresso(chapasDaFase(f), marcas)
          return (
            <li key={f.id}>
              <span className="fase"><b>{f.id}</b> {f.nome}<small>{diaMes(f.inicio)} a {diaMes(f.fim)}</small></span>
              <span className="trilho">
                {marcaHoje && <i className="hoje" style={{ left: marcaHoje }} title="Hoje" />}
                <span className="barra" style={{ left: pct(Date.parse(f.inicio) - Date.parse(inicio)), width: pct(Date.parse(f.fim) - Date.parse(f.inicio) + DIA) }}>
                  <i style={{ width: `${(p.concluidas / p.total) * 100}%` }} />
                </span>
              </span>
              <span className="feito">{pctBR((p.concluidas / p.total) * 100)}</span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
