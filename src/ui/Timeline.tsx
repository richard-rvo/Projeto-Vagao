import { useMarcas } from '../app/store'
import { ESCOPO, FASES, MARCOS, META, SEMANAS, TURNOS, chapasDaFase, faixa, projecao } from '../dados/cronograma'
import { VAGOES, VAGAO_POR_ID } from '../dados/vagoes'
import { diaUtilAnterior, diasUteis } from '../dominio/avanco'
import { hojeISO } from '../dominio/estado'
import { progresso } from '../dominio/progresso'
import { antecipacao, diaMes, pctBR, plural } from './formatos'
import './timeline.css'
import type { CSSProperties } from 'react'

const FERIADOS = [
  { nome: 'Natal', inicio: '2026-12-24', fim: '2026-12-25' },
  { nome: 'Ano Novo', inicio: '2026-12-31', fim: '2027-01-01' },
]
/** enquanto um vagão está em reparo, o outro opera */
const OPERACAO = [
  { vagaoId: 'vagao-01', inicio: '2026-12-14', fim: '2027-01-07' },
  { vagaoId: 'vagao-02', inicio: '2027-01-08', fim: '2027-02-05' },
]

const posicao = (inicio: string, fim: string) => {
  const f = faixa(inicio, fim)
  return { left: `${f.esquerda}%`, width: `${f.largura}%` }
}
const Feriados = () => <>{FERIADOS.map(f => <i key={f.nome} className="feriado" style={posicao(f.inicio, f.fim)} title={f.nome} />)}</>

/** Visão do projeto, só para leitura: a contingência (fase 01) e os marcos de cada vagão. */
export function Timeline() {
  const marcas: Record<string, ReturnType<typeof useMarcas>> = { 'vagao-01': useMarcas('vagao-01'), 'vagao-02': useMarcas('vagao-02') }
  const hoje = hojeISO()
  const exec = Object.fromEntries(VAGOES.flatMap(v => {
    const projetadas = projecao(v.id, marcas[v.id], hoje)
    return FASES.filter(f => f.vagaoId === v.id).map((f, i) => [f.id, projetadas[i]])
  }))
  // quem está em reparo muda a cada turno; o outro opera, até hoje no realizado
  const operacao = TURNOS.map((t, i) => {
    const fimTurno = TURNOS[i + 1] ? diaUtilAnterior(TURNOS[i + 1].desde) : hoje
    return { vagao: VAGOES.find(v => v.id !== t.vagaoId)!, de: t.desde, ate: fimTurno < hoje ? fimTurno : hoje }
  }).filter(o => o.de <= o.ate)
  return (
    <main className="timeline">
      <section>
        <h1>Contingência – Vagões 01 e 02</h1>
        <p className="mu">Previsto (linha de base) e realizado · meta de {META} chapas por dia útil · durações em dias úteis</p>
        <div className="quadro">
          <div className="gantt" style={{ '--semanas': SEMANAS.length } as CSSProperties}>
            <div className="linha cabecalho">
              <span />
              <ol>{SEMANAS.map(s => <li key={s.numero}><b>Semana {s.numero}</b>{diaMes(s.inicio)}</li>)}</ol>
            </div>
            {FASES.map(f => {
              const dias = plural(diasUteis(f.inicio, f.fim).length, 'dia', 'dias')
              const curta = faixa(f.inicio, f.fim).largura < 15
              const { inicio, realAte, projDe, fim, antes } = exec[f.id]
              const p = progresso(chapasDaFase(f), marcas[f.vagaoId])
              // o percentual fica ao lado da barra de baixo; sem nada realizado, no começo do previsto
              const fimReal = projDe && fim ? fim : realAte
              return (
                <div key={f.id} className="linha" data-vagao={f.vagaoId}>
                  <span className="rotulo"><span><b>{f.id}</b> <strong>{VAGAO_POR_ID[f.vagaoId].nome}</strong> – {f.nome}</span></span>
                  <span className="trilha">
                    <Feriados />
                    <span className={'barra' + (curta ? ' curta' : '')} style={posicao(f.inicio, f.fim)}>
                      <span className="dias">{dias}</span>
                      <span className="datas">{diaMes(f.inicio)}–{diaMes(f.fim)}</span>
                    </span>
                    {inicio && realAte && <span className="real" style={posicao(inicio, realAte)} />}
                    {projDe && fim && <span className="proj" style={posicao(projDe, fim)} />}
                    <span className="pct" style={{ left: fimReal ? `calc(${posicao(fimReal, fimReal).left} + ${posicao(fimReal, fimReal).width} + 6px)` : posicao(f.inicio, f.inicio).left }}>
                      {pctBR((p.concluidas / p.total) * 100)}
                    </span>
                    {inicio && (
                      <span className="exec" style={{ left: posicao(inicio, inicio).left }}>
                        {realAte ? `realizado ${diaMes(inicio)}–${diaMes(realAte)}` : 'projeção'}
                        {projDe && fim ? ` · projeção até ${diaMes(fim)}` : ''} · {antecipacao(antes!)}
                      </span>
                    )}
                  </span>
                </div>
              )
            })}
            <div className="linha operacao">
              <span className="rotulo"><strong>Vagão em operação</strong></span>
              <span className="trilha">
                <Feriados />
                {OPERACAO.map(o => (
                  <span key={o.vagaoId} className="plan" data-vagao={o.vagaoId} style={posicao(o.inicio, o.fim)}>
                    {VAGAO_POR_ID[o.vagaoId].nome}
                  </span>
                ))}
                {operacao.map(o => (
                  <span key={o.de} className="real op" data-vagao={o.vagao.id} style={posicao(o.de, o.ate)} title={`${o.vagao.nome} operando de ${diaMes(o.de)} a ${diaMes(o.ate)}`} />
                ))}
              </span>
            </div>
          </div>
        </div>
        <p className="mu nota">
          Barra clara é o previsto (cronograma publicado), escura o realizado e tracejada a projeção a {META} chapas por dia útil;
          o percentual é o das chapas do pacote já concluídas. Faixas hachuradas: Natal (24 e 25/12) e Ano Novo (31/12 e 01/01).
        </p>
      </section>

      {VAGOES.map(v => (
        <section key={v.id} data-vagao={v.id}>
          <h2>{v.nome}</h2>
          <p className="mu">Escopo: {ESCOPO[v.id]}</p>
          <ol className="marcos">
            {MARCOS[v.id].map(m => (
              <li key={m.titulo}>
                <h3>{m.titulo}</h3>
                <time>{m.mes}</time>
                <p>{m.detalhe}</p>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </main>
  )
}
