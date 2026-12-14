import { useMemo, useState, type FormEvent } from 'react'
import { SECAO_DE, useApp, useVagao } from '../app/store'
import type { LinhaPlano } from '../app/nuvem'
import { foraDoReport } from '../dados/secoes'
import { COLUNA_SEQ } from '../dados/sequencia'
import { hojeISO, registro } from '../dominio/estado'
import { csv } from '../dominio/historico'
import { rotuloStatus } from '../dominio/progresso'
import { diasDoPlano, gerarPlano, montarReport, type PontoS, type Report as Dados } from '../dominio/report'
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
        <Diario serie={r.serie} plano={plano} hoje={hoje} total={r.total} />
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
  if (!serie.length) return <div className="vazio">Ainda não há plano nem produção. Entre para editar e use <b>Gerar plano pela timeline</b>, em Leitura do período.</div>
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

/** Plano linear pela timeline: início, término e chapas; distribui pelos dias úteis. */
function GerarPlano({ total, temPlano, hoje }: { total: number; temPlano: boolean; hoje: string }) {
  const [f, setF] = useState({ inicio: hoje, fim: '', chapas: String(total) })
  const [confirmar, setConfirmar] = useState(false)
  const chapas = Math.max(0, Number(f.chapas) || 0)
  const dias = f.inicio && f.fim && f.fim >= f.inicio ? diasDoPlano(f.inicio, f.fim).length : 0
  const ritmo = dias ? chapas / dias : 0
  const gerar = (e: FormEvent) => {
    e.preventDefault()
    if (!dias || !chapas) return
    if (temPlano && !confirmar) { setConfirmar(true); return }
    useApp.getState().substituirPlano(gerarPlano(f.inicio, f.fim, chapas))
    setConfirmar(false)
  }
  return (
    <details className="gerar nao-imprime" open={!temPlano}>
      <summary>Gerar plano pela timeline</summary>
      <form className="form-desvio" onSubmit={gerar}>
        <label className="campo">Início<input type="date" required value={f.inicio} onChange={e => { setF({ ...f, inicio: e.target.value }); setConfirmar(false) }} /></label>
        <label className="campo">Término<input type="date" required min={f.inicio} value={f.fim} onChange={e => { setF({ ...f, fim: e.target.value }); setConfirmar(false) }} /></label>
        <label className="campo">Chapas<input type="number" min={1} required value={f.chapas} onChange={e => { setF({ ...f, chapas: e.target.value }); setConfirmar(false) }} /></label>
        <p className="mu r-nota largo">
          {dias ? <>{dias} dias úteis · cerca de <b>{num(ritmo)} chapas/dia</b>. Fins de semana, Natal e Ano Novo ficam de fora.</>
            : 'Informe início e término: as chapas são distribuídas por igual nos dias úteis.'}
        </p>
        <div className="acoes-g">
          <button className={'btn ' + (confirmar ? 'perigo' : 'primario')} disabled={!dias || !chapas}>
            {confirmar ? 'Substituir o plano atual' : 'Gerar plano'}
          </button>
          {confirmar && <>
            <span className="mu r-nota">As ocorrências já anotadas serão apagadas.</span>
            <button type="button" className="btn" onClick={() => setConfirmar(false)}>Cancelar</button>
          </>}
        </div>
      </form>
    </details>
  )
}

function Diario({ serie, plano, hoje, total }: { serie: PontoS[]; plano: LinhaPlano[]; hoje: string; total: number }) {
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
      {usuario && <GerarPlano total={total} temPlano={plano.length > 0} hoje={hoje} />}
      {!serie.length && !usuario && <div className="vazio">Nenhum dia planejado. Quem tem acesso entra para editar e gera o plano.</div>}
      {serie.length > 0 && <div className="tabela-rolagem r-diario-rolagem">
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
      </div>}
      {usuario && (
        <form className="form-desvio nao-imprime" onSubmit={adicionar} aria-label="Adicionar ou ajustar um dia">
          <label className="campo">Dia<input type="date" required value={novo.dia} onChange={e => setNovo({ ...novo, dia: e.target.value })} /></label>
          <label className="campo">Planejado<input type="number" min={0} value={novo.planejado} onChange={e => setNovo({ ...novo, planejado: e.target.value })} /></label>
          <label className="campo largo">Ocorrência<input value={novo.ocorrencia} onChange={e => setNovo({ ...novo, ocorrencia: e.target.value })} /></label>
          <button className="btn">Adicionar dia</button>
        </form>
      )}
      <p className="mu r-nota">O real vem das chapas concluídas em cada data (marque no Modelo 3D ou no mapa abaixo).</p>
    </div>
  )
}

/**
 * Mapa de chapas na mesma estrutura do 3D: as seções de fundo formam um piso só, lado a lado,
 * com a borda de chapas largas (2 colunas cada) em cima. As demais seções, uma grade cada.
 */
function Mapa({ chapas, estado }: { chapas: Chapa[]; estado: EstadoSalvo }) {
  const blocos = useMemo(() => {
    const m = new Map<string, Chapa[]>()
    for (const c of chapas) { const k = c.secaoId + (c.subId ? '|' + c.subId : ''); m.set(k, [...(m.get(k) ?? []), c]) }
    return [...m.values()]
  }, [chapas])
  const fundos = blocos.filter(cs => SECAO_DE[cs[0].id].grupo === 'fundo')
  const outros = blocos.filter(cs => SECAO_DE[cs[0].id].grupo !== 'fundo')
  const abrir = (id: string) => {
    const s = useApp.getState()
    s.irPagina('modelo')
    s.enviar({ tipo: 'irPara', secaoId: SECAO_DE[id].id })
    s.selecionar(id)
  }
  const colunas = (cs: Chapa[]) => Math.max(...cs.filter(c => !borda(c)).map(c => c.coluna), ...cs.filter(borda).map(c => c.coluna * 2))
  const grade = (cs: Chapa[]) => (
    <div className="mapa-grade" style={{ gridTemplateColumns: `repeat(${colunas(cs)}, minmax(0, 1fr))` }}>
      {cs.map(c => <Celula key={c.id} c={c} estado={estado} abrir={abrir} />)}
    </div>
  )
  const nome = (cs: Chapa[]) => SECAO_DE[cs[0].id].nome + (cs[0].subId ? ` · ${cs[0].subId}` : '')

  return (
    <section className="r-painel">
      <h2>Mapa de chapas · status em {dataBR(hojeISO())}</h2>
      {fundos.length > 0 && <p className="mu r-nota">Ordem de execução por coluna, de 1 a 20 (número na chapa da borda).</p>}
      {fundos.length > 0 && (
        <div className="piso" style={{ gridTemplateColumns: fundos.map(cs => `${colunas(cs)}fr`).join(' ') }}>
          {fundos.map(cs => <h3 key={'n' + cs[0].id}>{nome(cs)}</h3>)}
          {fundos.map(cs => <div key={cs[0].id}>{grade(cs)}</div>)}
        </div>
      )}
      {outros.length > 0 && (
        <div className="mapas">
          {outros.map(cs => <div key={cs[0].id} className="mapa"><h3>{nome(cs)}</h3>{grade(cs)}</div>)}
        </div>
      )}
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

/** Borda superior do fundo: chapas largas, cada uma ocupa 2 colunas do piso (como no 3D). */
const borda = (c: Chapa) => SECAO_DE[c.id].grupo === 'fundo' && c.linha === 1

function Celula({ c, estado, abrir }: { c: Chapa; estado: EstadoSalvo; abrir: (id: string) => void }) {
  const sec = SECAO_DE[c.id]
  const reg = registro(estado, c.id)
  const fora = foraDoReport(c)
  const larga = borda(c)
  return (
    <button className={'cel-chapa' + (fora ? ' fora' : '') + (larga ? ' larga' : '')}
      style={{
        gridRow: c.linha,
        gridColumn: larga ? `${c.coluna * 2 - 1} / span 2` : c.coluna,
        background: fora ? undefined : reg.status === 'pendente' ? 'var(--ln)' : corStatus(reg.status, sec.acao),
      }}
      title={`${c.id} · ${fora ? 'fora do escopo do report' : rotuloStatus(reg.status, sec.acao)}${reg.data ? ' · ' + dataBR(reg.data) : ''}`}
      aria-label={`${c.id}: ${fora ? 'fora do escopo' : rotuloStatus(reg.status, sec.acao)}`}
      onClick={() => abrir(c.id)}>{larga && COLUNA_SEQ[c.id] ? <span className="seq">{COLUNA_SEQ[c.id]}</span> : null}</button>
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
