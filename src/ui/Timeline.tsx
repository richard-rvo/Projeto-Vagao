import { useMarcas } from '../app/store'
import { ESCOPO, FASES, MARCOS, META, SEMANAS, chapasDaFase, faixa, projecao } from '../dados/cronograma'
import { VAGOES, VAGAO_POR_ID } from '../dados/vagoes'
import { diasUteis } from '../dominio/avanco'
import { hojeISO } from '../dominio/estado'
import { progresso } from '../dominio/progresso'
import { diaMes, pctBR, plural } from './formatos'
import './timeline.css'
import type { CSSProperties } from 'react'

const FERIADOS = [
  { nome: 'Natal', inicio: '2026-12-24', fim: '2026-12-25' },
  { nome: 'Ano Novo', inicio: '2026-12-31', fim: '2027-01-01' },
]
const posicao = (inicio: string, fim: string) => {
  const f = faixa(inicio, fim)
  return { left: `${f.esquerda}%`, width: `${f.largura}%` }
}
const Feriados = () => <>{FERIADOS.map(f => <i key={f.nome} className="feriado" style={posicao(f.inicio, f.fim)} title={f.nome} />)}</>

/** Uma amostra da barra em cada cor de vagão. */
const Amostras = ({ classe }: { classe: string }) => <>{VAGOES.map(v => <i key={v.id} className={classe} data-vagao={v.id} />)}</>

/** O quadro da contingência (fase 01): previsto, realizado e projeção de cada pacote. */
export function Contingencia() {
  const marcas: Record<string, ReturnType<typeof useMarcas>> = { 'vagao-01': useMarcas('vagao-01'), 'vagao-02': useMarcas('vagao-02') }
  const hoje = hojeISO()
  const exec = Object.fromEntries(VAGOES.flatMap(v => {
    const projetadas = projecao(v.id, marcas[v.id], hoje)
    return FASES.filter(f => f.vagaoId === v.id).map((f, i) => [f.id, projetadas[i]])
  }))
  return (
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
            const { inicio, realAte, projDe, fim } = exec[f.id]
            const p = progresso(chapasDaFase(f), marcas[f.vagaoId])
            // o percentual fica à direita da barra de baixo; sem nada realizado, à direita do previsto
            const ponta = (projDe && fim ? fim : realAte) ?? f.fim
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
                  <span className={'pct' + (realAte || projDe ? '' : ' previsto')} style={{ left: `calc(${posicao(ponta, ponta).left} + ${posicao(ponta, ponta).width} + 6px)` }}>
                    {pctBR((p.concluidas / p.total) * 100)}
                  </span>
                </span>
              </div>
            )
          })}
        </div>
      </div>
      <ul className="legenda" aria-label="Legenda">
        <li><Amostras classe="plan" /> Previsto (cronograma publicado)</li>
        <li><Amostras classe="real" /> Realizado</li>
        <li><Amostras classe="proj" /> Projeção a {META} chapas por dia útil</li>
        <li><b>0,0%</b> Chapas do pacote já concluídas</li>
        <li><i className="feriado" /> Natal (24 e 25/12) e Ano Novo (31/12 e 01/01)</li>
      </ul>
    </section>
  )
}

/** Visão do projeto, só para leitura: a contingência (fase 01) e os marcos de cada vagão. */
export function Timeline() {
  return (
    <main className="timeline">
      <Contingencia />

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
