import { useMemo } from 'react'
import { useApp, useMarcas, useVagao } from '../../app/store'
import { META, TURNOS, plano, projecao } from '../../dados/cronograma'
import { montarAvanco, type LinhaDiario } from '../../dominio/avanco'
import { hojeISO } from '../../dominio/estado'
import { dataBR, pctBR, sinal } from '../formatos'
import { ToggleVagao } from '../ToggleVagao'
import { CurvaS } from './CurvaS'
import { Diario } from './Diario'
import { Mapa } from './Mapa'
import { TimelineAvanco } from './TimelineAvanco'
import './report.css'

const SEM_DIARIO: Record<string, LinhaDiario> = {}

/** Fase 01 de um vagão: situação, avanço por fase, curva S, mapa de chapas e diário. */
export function Report() {
  const vagao = useVagao()
  const marcas = useMarcas()
  const diario = useApp(s => s.dados.diario[s.vagaoId]) ?? SEM_DIARIO
  const hoje = hojeISO()
  const a = useMemo(() => montarAvanco(plano(vagao.id), marcas, diario, hoje), [vagao.id, marcas, diario, hoje])
  const operando = a.situacao === 'em operação'
  const fimProjetado = projecao(vagao.id, marcas, hoje).map(p => p.fim).filter(f => f !== null).sort().at(-1)
  return (
    <main className="report" data-vagao={vagao.id}>
      <header>
        <div>
          <h1>Contingência – {vagao.nome}</h1>
          <p className="mu">
            {operando ? `Em operação desde ${dataBR(TURNOS.at(-1)!.desde)}`
              : `Reparo desde ${dataBR(a.inicio)} · meta de ${META} chapas por dia útil${fimProjetado ? ` · fim projetado ${dataBR(fimProjetado)}` : ''}`}
            {' '}· realizado até {dataBR(hoje)}
          </p>
        </div>
        <ToggleVagao />
      </header>

      <dl className="resumo">
        <div className={'situacao ' + a.situacao.replaceAll(' ', '-')}><dt>Situação</dt><dd>{a.situacao}</dd></div>
        <div><dt>Avanço</dt><dd>{pctBR(a.realPct)}<small>{a.feitas} de {a.total} chapas</small></dd></div>
        <div><dt>Previsto</dt><dd>{operando ? '—' : <>{pctBR(a.previstoPct)}<small>até hoje</small></>}</dd></div>
        <div><dt>Desvio</dt><dd className={a.desvioChapas < 0 ? 'negativo' : ''}>{operando ? '—' : <>{sinal(a.desvioChapas)}<small>chapas</small></>}</dd></div>
      </dl>

      <TimelineAvanco vagaoId={vagao.id} hoje={hoje} />

      <div className="colunas">
        <div>
          <CurvaS dias={a.dias} hoje={hoje} />
          <Mapa />
        </div>
        <Diario key={vagao.id} dias={a.dias} hoje={hoje} />
      </div>
    </main>
  )
}
