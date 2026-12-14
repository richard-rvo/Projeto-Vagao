import { useMemo, useState, type FormEvent } from 'react'
import { SECAO_DE, useApp, useVagao } from '../app/store'
import type { LinhaPlano } from '../app/nuvem'
import { foraDoReport } from '../dados/secoes'
import { hojeISO, registro } from '../dominio/estado'
import { csv } from '../dominio/historico'
import { rotuloStatus } from '../dominio/progresso'
import { montarReport, type PontoS, type Report as Dados } from '../dominio/report'
import type { Chapa, EstadoSalvo } from '../dominio/tipos'
import { Acesso } from './Acesso'
import { Avisos } from './Avisos'
import { corStatus, dataBR, diaMes } from './formatos'

const SEM_PLANO: LinhaPlano[] = []
const num = (n: number, casas = 1) => n.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })

/** Report de acompanhamento no padrão do OPR: KPIs, curva S, leitura diária e mapa de chapas. */
export function Report() {
  const vagao = useVagao()
  const estado = useApp(s => s.estado)
  const plano = useApp(s => s.plano[s.vagaoId]) ?? SEM_PLANO
  const nav = useApp(s => s.nav)
  const secao = nav.nivel === 'secao' ? vagao.secoes.find(s => s.id === nav.secaoId) ?? null : null
  const todas = useMemo(() => (secao ? vagao.chapas.filter(c => c.secaoId === secao.id) : vagao.chapas), [vagao, secao])
  /** no report entram só as chapas do escopo (sem a fileira sob a comporta) */
  const chapas = useMemo(() => todas.filter(c => !foraDoReport(c)), [todas])
  const hoje = hojeISO()
  const r = useMemo(() => montarReport(chapas, estado, plano, hoje), [chapas, estado, plano, hoje])
  const escopo = secao ? secao.nome : vagao.escopo

  return (
    <main className="pagina-report">
      <header className="r-topo">
        <div className="r-cab">
          <h1 className="r-titulo">Contingência – {vagao.nome}</h1>
          <p className="mu">Report de acompanhamento · {escopo} · realizado até {dataBR(hoje)}</p>
        </div>
        <div className="r-acoes nao-imprime">
          <div className="r-export" role="group" aria-label="Exportar">
            <button className="btn" onClick={() => window.print()}>Exportar PDF</button>
            <button className="btn" onClick={() => baixarCsv(vagao.nome, r, chapas, estado)}>Exportar CSV</button>
          </div>
          <Acesso />
        </div>
      </header>
      <Avisos />

      <section className="r-kpis" aria-label="Indicadores">
        <div className={`r-selo ${r.situacao.replace(' ', '-')}`}>
          <b>{r.situacao.toUpperCase()}</b>
          <span>{r.desvioPP > 0 ? '+' : r.desvioPP < 0 ? '−' : ''}{num(Math.abs(r.desvioPP))} p.p. no avanço</span>
        </div>
        <Kpi val={`${num(r.realPct)}%`} rot="avanço real" nota={`previsto ${num(r.previstoPct)}% em ${diaMes(hoje)}`} destaque />
        <Kpi val={`${r.feitas} / ${r.total}`} rot="chapas concluídas" nota={`${r.restantes} a executar`} />
        <Kpi val={`${r.desvioChapas > 0 ? '+' : r.desvioChapas < 0 ? '−' : ''}${Math.abs(r.desvioChapas)}`} rot="chapas de desvio"
          nota={r.media ? `≈ ${num(Math.abs(r.desvioChapas) / r.media)} dia de produção real` : 'sem produção registrada'} alerta={r.desvioChapas < 0} />
        <Kpi val={r.tendencia ? diaMes(r.tendencia) : '—'} rot="término (tendência)"
          nota={`plano ${r.terminoPlano ? diaMes(r.terminoPlano) : '—'}${r.ritmoNecessario ? ` · exige ${r.ritmoNecessario} chapas/dia` : ''}`}
          alerta={!!(r.tendencia && r.terminoPlano && r.tendencia > r.terminoPlano)} />
      </section>

      <section className="r-grade">
        <div className="r-painel">
          <h2>Curva S – {escopo} (% acumulado)</h2>
          <CurvaS serie={r.serie} hoje={hoje} />
          <p className="mu r-leitura">
            Média real: <b>{num(r.media)} chapas/dia útil</b>.
            {r.tendencia && r.terminoPlano && (r.tendencia > r.terminoPlano
              ? <> Tendência de término em <b>{dataBR(r.tendencia)}</b>, depois do plano ({dataBR(r.terminoPlano)}).</>
              : <> Tendência de término em <b>{dataBR(r.tendencia)}</b>, dentro do plano ({dataBR(r.terminoPlano)}).</>)}
          </p>
        </div>
        <Diario serie={r.serie} plano={plano} hoje={hoje} />
      </section>

      <Mapa chapas={todas} estado={estado} />
    </main>
  )
}

function Kpi({ val, rot, nota, destaque, alerta }: { val: string; rot: string; nota: string; destaque?: boolean; alerta?: boolean }) {
  return (
    <div className={'r-kpi' + (destaque ? ' destaque' : '') + (alerta ? ' alerta' : '')}>
      <span className="val">{val}</span>
      <span className="rot">{rot}</span>
      <span className="mu">{nota}</span>
    </div>
  )
}

function CurvaS({ serie, hoje }: { serie: PontoS[]; hoje: string }) {
  if (!serie.length) return <div className="vazio">Sem plano nem produção registrados. Cadastre o plano diário ao lado.</div>
  const W = 640, H = 280, e = 44, d = 16, t = 14, b = 30
  const x = (i: number) => e + (serie.length === 1 ? (W - e - d) / 2 : (i * (W - e - d)) / (serie.length - 1))
  const y = (p: number) => t + (H - t - b) * (1 - p / 100)
  const linha = (vals: (number | null)[]) => vals.map((v, i) => (v == null ? '' : `${i && vals[i - 1] != null ? 'L' : 'M'}${x(i)},${y(v)}`)).join('')
  const iHoje = serie.findLastIndex(p => p.dia <= hoje)
  const passo = Math.ceil(serie.length / 10)
  const ultimoReal = serie[iHoje]
  return (
    <figure className="curva-s">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Curva S: previsto e real acumulados">
        {[0, 25, 50, 75, 100].map(p => (
          <g key={p}><line className="grade" x1={e} x2={W - d} y1={y(p)} y2={y(p)} /><text className="eixo" x={e - 8} y={y(p) + 4} textAnchor="end">{p}%</text></g>
        ))}
        {serie.map((p, i) => i % passo === 0 && <text key={p.dia} className="eixo" x={x(i)} y={H - 8} textAnchor="middle">{diaMes(p.dia)}</text>)}
        {iHoje >= 0 && <line className="hoje" x1={x(iHoje)} x2={x(iHoje)} y1={t} y2={H - b} />}
        <path className="s-plan" d={linha(serie.map(p => p.planPct))} />
        <path className="s-real" d={linha(serie.map(p => p.realPct))} />
        {ultimoReal?.realPct != null && <text className="s-valor" x={x(iHoje) + 6} y={y(ultimoReal.realPct) - 6}>{num(ultimoReal.realPct)}%</text>}
      </svg>
      <figcaption className="leg">
        <span className="st"><i className="traco plan" />Previsto</span>
        <span className="st"><i className="traco real" />Real</span>
        <span className="st"><i className="traco hojei" />Hoje</span>
      </figcaption>
    </figure>
  )
}

function Diario({ serie, plano, hoje }: { serie: PontoS[]; plano: LinhaPlano[]; hoje: string }) {
  const usuario = useApp(s => s.usuario)
  const { salvarLinhaPlano, removerLinhaPlano } = useApp.getState()
  const [novo, setNovo] = useState({ dia: hoje, planejado: '', ocorrencia: '' })
  const doPlano = Object.fromEntries(plano.map(l => [l.dia, l]))

  const atualizar = (dia: string, campo: 'planejado' | 'ocorrencia', valor: string) => {
    const atual = doPlano[dia] ?? { dia, planejado: 0, ocorrencia: '' }
    const l = { ...atual, [campo]: campo === 'planejado' ? Math.max(0, Number(valor) || 0) : valor.trim() }
    if (l.planejado !== atual.planejado || l.ocorrencia !== atual.ocorrencia || !doPlano[dia]) salvarLinhaPlano(l)
  }
  const adicionar = (e: FormEvent) => {
    e.preventDefault()
    if (!novo.dia) return
    salvarLinhaPlano({ dia: novo.dia, planejado: Math.max(0, Number(novo.planejado) || 0), ocorrencia: novo.ocorrencia.trim() })
    setNovo({ dia: '', planejado: '', ocorrencia: '' })
  }

  return (
    <div className="r-painel">
      <h2>Leitura do período</h2>
      <div className="tabela-rolagem r-diario-rolagem">
        <table className="tabela r-diario">
          <thead><tr><th>Dia</th><th className="num">Plan.</th><th className="num">Real</th><th>Ocorrência</th>{usuario && <th><span className="sr">Ações</span></th>}</tr></thead>
          <tbody>
            {serie.map(p => (
              <tr key={`${p.dia}|${p.plan}|${p.ocorrencia}`} className={p.dia > hoje ? 'futuro' : p.real < p.plan ? 'abaixo' : ''}>
                <td className="num">{diaMes(p.dia)}</td>
                <td className="num">{usuario
                  ? <input className="cel" type="number" min={0} defaultValue={p.plan} aria-label={`Planejado em ${diaMes(p.dia)}`}
                      onBlur={e => atualizar(p.dia, 'planejado', e.target.value)} />
                  : p.plan}</td>
                <td className="num">{p.dia > hoje ? '' : p.real}</td>
                <td>{usuario
                  ? <input className="cel largo" defaultValue={p.ocorrencia} placeholder="—" aria-label={`Ocorrência em ${diaMes(p.dia)}`}
                      onBlur={e => atualizar(p.dia, 'ocorrencia', e.target.value)} />
                  : p.ocorrencia || '—'}</td>
                {usuario && <td>{doPlano[p.dia] && <button className="remover" onClick={() => removerLinhaPlano(p.dia)}>Remover</button>}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {usuario && (
        <form className="form-desvio nao-imprime" onSubmit={adicionar}>
          <label className="campo">Dia<input type="date" required value={novo.dia} onChange={e => setNovo({ ...novo, dia: e.target.value })} /></label>
          <label className="campo">Planejado<input type="number" min={0} value={novo.planejado} onChange={e => setNovo({ ...novo, planejado: e.target.value })} /></label>
          <label className="campo largo">Ocorrência<input value={novo.ocorrencia} onChange={e => setNovo({ ...novo, ocorrencia: e.target.value })} /></label>
          <button className="btn primario">Adicionar dia</button>
        </form>
      )}
      <p className="mu r-nota">O real vem das chapas concluídas em cada data (marque no Modelo 3D ou no mapa abaixo).</p>
    </div>
  )
}

/** Mapa de chapas por seção, na posição de cada uma (linha × coluna). Clique abre a chapa no 3D. */
function Mapa({ chapas, estado }: { chapas: Chapa[]; estado: EstadoSalvo }) {
  const blocos = useMemo(() => {
    const m = new Map<string, Chapa[]>()
    for (const c of chapas) { const k = c.secaoId + (c.subId ? ' · ' + c.subId : ''); m.set(k, [...(m.get(k) ?? []), c]) }
    return [...m.entries()]
  }, [chapas])
  const abrir = (id: string) => {
    const s = useApp.getState()
    s.irPagina('modelo')
    s.enviar({ tipo: 'irPara', secaoId: SECAO_DE[id].id })
    s.selecionar(id)
  }
  return (
    <section className="r-painel">
      <h2>Mapa de chapas · status em {dataBR(hojeISO())}</h2>
      <div className="mapas">
        {blocos.map(([k, cs]) => {
          const cols = Math.max(...cs.map(c => c.coluna))
          const sec = SECAO_DE[cs[0].id]
          return (
            <div key={k} className="mapa">
              <h3>{sec.nome}{cs[0].subId ? ` · ${cs[0].subId}` : ''}</h3>
              <div className="mapa-grade" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
                {cs.map(c => {
                  const reg = registro(estado, c.id)
                  const fora = foraDoReport(c)
                  return <button key={c.id} className={'cel-chapa' + (fora ? ' fora' : '')} style={{ gridRow: c.linha, gridColumn: c.coluna, background: fora ? undefined : reg.status === 'pendente' ? 'var(--ln)' : corStatus(reg.status, sec.acao) }}
                    title={`${c.id} · ${fora ? 'fora do escopo do report' : rotuloStatus(reg.status, sec.acao)}${reg.data ? ' · ' + dataBR(reg.data) : ''}`} onClick={() => abrir(c.id)} />
                })}
              </div>
            </div>
          )
        })}
      </div>
      <div className="leg">
        <span className="st"><i className="dot" style={{ background: 'var(--sb)' }} />Substituída</span>
        <span className="st"><i className="dot" style={{ background: 'var(--rp)' }} />Reparada</span>
        <span className="st"><i className="dot" style={{ background: 'var(--ok)' }} />Trocada</span>
        <span className="st"><i className="dot" style={{ background: 'var(--am)' }} />Em andamento</span>
        <span className="st"><i className="dot" style={{ background: 'var(--ln)' }} />A executar</span>
        <span className="st"><i className="dot cel-chapa fora" />Fora do escopo (sob a comporta)</span>
      </div>
    </section>
  )
}

function baixarCsv(nome: string, r: Dados, chapas: Chapa[], estado: EstadoSalvo) {
  const linhas: (string | number)[][] = [
    ['Report', nome], ['Emitido em', dataBR(hojeISO())], ['Situação', r.situacao],
    ['Avanço real (%)', num(r.realPct)], ['Previsto (%)', num(r.previstoPct)], ['Desvio (p.p.)', num(r.desvioPP)],
    ['Chapas concluídas', r.feitas], ['Total', r.total], ['Término plano', dataBR(r.terminoPlano)], ['Término tendência', dataBR(r.tendencia)],
    [],
    ['Dia', 'Planejado', 'Real', 'Previsto acum. (%)', 'Real acum. (%)', 'Ocorrência'],
    ...r.serie.map(p => [dataBR(p.dia), p.plan, p.real, num(p.planPct), p.realPct == null ? '' : num(p.realPct), p.ocorrencia]),
    [],
    ['Chapa', 'Seção', 'Status', 'Data', 'Observação'],
    ...chapas.map(c => { const g = registro(estado, c.id); const s = SECAO_DE[c.id]; return [c.id, s.nome, rotuloStatus(g.status, s.acao), dataBR(g.data), g.obs] }),
  ]
  const url = URL.createObjectURL(new Blob(['﻿' + csv(linhas)], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `report-${nome.toLowerCase().replace(/\s+/g, '-')}-${hojeISO()}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
