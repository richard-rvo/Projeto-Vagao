import { useMarcas } from '../../app/store'
import { FASES, TURNOS, chapasDaFase, projecao } from '../../dados/cronograma'
import { progresso } from '../../dominio/progresso'
import { antecipacao, diaMes, pctBR } from '../formatos'

const DIA = 86_400_000

/** Por pacote: a barra publicada e, embaixo, o real com a projeção, preenchido pelo % concluído. */
export function TimelineAvanco({ vagaoId, hoje }: { vagaoId: string; hoje: string }) {
  const marcas = useMarcas(vagaoId)
  const fases = FASES.filter(f => f.vagaoId === vagaoId)
  const linhas = projecao(vagaoId, marcas, hoje).map((p, i) => {
    // sem fim: o pacote parou quando o vagão voltou a operar
    const ate = p.fim ?? TURNOS.at(-1)!.desde
    return { fase: fases[i], ...p, ate }
  })
  const inicio = [...fases.map(f => f.inicio), ...linhas.flatMap(l => l.inicio ?? [])].sort()[0]
  const fim = [...fases.map(f => f.fim), ...linhas.map(l => l.ate)].sort().at(-1)!
  const total = Date.parse(fim) - Date.parse(inicio) + DIA
  const pct = (ms: number) => `${(ms / total) * 100}%`
  const trecho = (de: string, ate: string) => ({ left: pct(Date.parse(de) - Date.parse(inicio)), width: pct(Date.parse(ate) - Date.parse(de) + DIA) })
  const marcaHoje = hoje >= inicio && hoje <= fim ? pct(Date.parse(hoje) - Date.parse(inicio) + DIA / 2) : null
  return (
    <section aria-label="Timeline de avanço">
      <h2>Timeline de avanço <small>barra cheia: publicado · barra contornada: real e projeção</small></h2>
      <ol className="fases">
        {linhas.map(({ fase: f, inicio: real, fim: final, antes, ate }) => {
          const p = progresso(chapasDaFase(f), marcas)
          return (
            <li key={f.id}>
              <span className="fase">
                <b>{f.id}</b> {f.nome}
                <small>publicado {diaMes(f.inicio)} a {diaMes(f.fim)}</small>
                {real && <small className="real">
                  {final ? `${diaMes(real)} a ${diaMes(final)}` : `iniciado ${diaMes(real)}, pausado`} · {antecipacao(antes!)}
                </small>}
              </span>
              <span className="trilho">
                {marcaHoje && <i className="hoje" style={{ left: marcaHoje }} title="Hoje" />}
                <span className="publicado" style={trecho(f.inicio, f.fim)} />
                {real && <span className="barra" style={trecho(real, ate)}><i style={{ width: `${(p.concluidas / p.total) * 100}%` }} /></span>}
              </span>
              <span className="feito">{pctBR((p.concluidas / p.total) * 100)}</span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
