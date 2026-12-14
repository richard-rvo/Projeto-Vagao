import { useMemo, useState } from 'react'
import { CHAPA_POR_ID, SECAO_DE, useApp, useVagao } from '../app/store'
import { feita, hojeISO, registro } from '../dominio/estado'
import { csv, historicoDiario } from '../dominio/historico'
import { evolucao, progresso, rotuloStatus } from '../dominio/progresso'
import type { Acao, Chapa, EstadoSalvo, Secao, Status } from '../dominio/tipos'
import { Avisos } from './Avisos'
import { corStatus, dataBR, pctBR, plural } from './formatos'
import { GraficoEvolucao, Sparkline } from './GraficoEvolucao'
import { Barra, Legenda } from './PainelLateral'

/**
 * Página só de gráficos: evolução e resultado do vagão (ou da seção escolhida no painel),
 * um cartão por seção, os desvios de cada bloco de trabalho e os comentários das chapas.
 */
export function Graficos() {
  const vagao = useVagao()
  const estado = useApp(s => s.estado)
  const nav = useApp(s => s.nav)
  const secao = nav.nivel === 'secao' ? vagao.secoes.find(s => s.id === nav.secaoId) ?? null : null
  const secoes = useMemo(() => (secao ? [secao] : vagao.secoes), [secao, vagao])
  const chapas = useMemo(() => vagao.chapas.filter(c => secoes.includes(SECAO_DE[c.id])), [vagao, secoes])
  const p = useMemo(() => progresso(chapas, estado), [chapas, estado])
  const pontos = useMemo(() => evolucao(chapas, estado), [chapas, estado])
  const desvios = secoes.reduce((n, s) => n + (estado.desvios[s.id]?.length ?? 0), 0)
  const reparo = secoes.some(s => s.acao === 'reparo')
  const troca = secoes.some(s => s.acao === 'troca')
  const nomeEscopo = secao ? secao.nome : 'Todas as seções'

  return (
    <main className="pagina-graficos">
      <header className="g-topo">
        <h1 className="titulo"><img className="marca" src={import.meta.env.BASE_URL + "favicon.svg"} alt="" width={36} height={36} />Gráficos</h1>
        <div className="mig">{vagao.nome} › <b>{nomeEscopo}</b></div>
      </header>
      <Avisos />

      <section className="kpis" aria-label="Resumo">
        <div className="kpi heroi">
          <span className="rot">Chapas terminadas</span>
          <span className="val">{p.pct}%</span>
          <span className="mu">{p.concluidas} de {p.total}</span>
          <Barra p={p} cor={troca ? 'var(--ok)' : 'var(--rp)'} />
        </div>
        {troca && <Kpi rot="Trocadas" val={contar(chapas, estado, 'concluida', 'troca')} cor="var(--ok)" />}
        {reparo && <Kpi rot="Reparadas" val={contar(chapas, estado, 'concluida', 'reparo')} cor="var(--rp)" />}
        {reparo && <Kpi rot="Substituídas" val={p.substituidas} cor="var(--sb)" />}
        <Kpi rot="Em andamento" val={p.emAndamento} cor="var(--am)" />
        <Kpi rot="Pendentes" val={p.total - p.concluidas - p.emAndamento} cor="var(--em)" />
        <Kpi rot="Desvios registrados" val={desvios} />
      </section>

      <section className="painel-g">
        <div className="cab-g">
          <h2>Evolução · {nomeEscopo}</h2>
          <span className="mu">Chapas terminadas (acumulado) por data de conclusão, de {p.total}</span>
        </div>
        <GraficoEvolucao pontos={pontos} total={p.total} rotulo={`Evolução de ${nomeEscopo}`} />
      </section>

      <Historico chapas={chapas} mostrarSecao={!secao} nomeEscopo={nomeEscopo} />

      {!secao && <PorSecao />}

      <Desvios secoes={secoes} />
      <Comentarios chapas={chapas} mostrarSecao={!secao} />
      <Legenda troca={troca} reparo={reparo} />
    </main>
  )
}

function contar(chapas: Chapa[], estado: EstadoSalvo, status: Status, acao: Acao) {
  return chapas.filter(c => SECAO_DE[c.id].acao === acao && registro(estado, c.id).status === status).length
}

function Kpi({ rot, val, cor }: { rot: string; val: number; cor?: string }) {
  return (
    <div className="kpi">
      <span className="rot">{cor && <i className="dot" style={{ background: cor }} />}{rot}</span>
      <span className="val">{val}</span>
    </div>
  )
}

/** Um cartão por seção (bloco de trabalho): %, barra, curva e o que foi anotado. Clique abre a seção. */
function PorSecao() {
  const vagao = useVagao()
  const estado = useApp(s => s.estado)
  const enviar = useApp(s => s.enviar)
  return (
    <section className="painel-g">
      <div className="cab-g"><h2>Por seção</h2><span className="mu">Clique num cartão para ver só aquela seção</span></div>
      <div className="mini-grade">
        {vagao.secoes.map(s => {
          const cs = vagao.chapas.filter(c => c.secaoId === s.id)
          const pr = progresso(cs, estado)
          const obs = cs.filter(c => registro(estado, c.id).obs.trim()).length
          const dv = estado.desvios[s.id]?.length ?? 0
          return (
            <button key={s.id} className="mini" onClick={() => enviar({ tipo: 'irPara', secaoId: s.id })}
              aria-label={`${s.nome}: ${pr.pct}% (${pr.concluidas} de ${pr.total})`}>
              <span className="mini-cab"><b>{s.nome}</b><span className="pct">{pr.pct}%</span></span>
              <Barra p={pr} cor={s.acao === 'reparo' ? 'var(--rp)' : 'var(--ok)'} />
              <Sparkline pontos={evolucao(cs, estado)} />
              <span className="mu mini-rod">
                {pr.concluidas}/{pr.total}{pr.substituidas ? ` · ${pr.substituidas} subst.` : ''}
                {' · '}{plural(dv, 'desvio', 'desvios')} · {plural(obs, 'comentário', 'comentários')}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

/** Desvios por bloco de trabalho: o que saiu do planejado em cada seção, com data. */
function Desvios({ secoes }: { secoes: Secao[] }) {
  const estado = useApp(s => s.estado)
  const { adicionarDesvio, removerDesvio } = useApp.getState()
  const [secaoId, setSecaoId] = useState('')
  const [data, setData] = useState(hojeISO())
  const [texto, setTexto] = useState('')
  const alvo = secoes.some(s => s.id === secaoId) ? secaoId : secoes[0].id
  const registrar = () => {
    if (!texto.trim()) return
    adicionarDesvio(alvo, data || hojeISO(), texto)
    setTexto('')
  }
  const comDesvio = secoes.filter(s => estado.desvios[s.id]?.length)

  return (
    <section className="painel-g">
      <div className="cab-g"><h2>Desvios por bloco de trabalho</h2><span className="mu">Ficam no backup junto com as chapas</span></div>
      <form className="form-desvio" onSubmit={e => { e.preventDefault(); registrar() }}>
        {secoes.length > 1 && (
          <label className="campo">Bloco
            <select value={alvo} onChange={e => setSecaoId(e.target.value)}>
              {secoes.map(s => <option key={s.id} value={s.id}>{s.nome}</option>)}
            </select>
          </label>
        )}
        <label className="campo">Data
          <input type="date" min="2020-01-01" max="2099-12-31" value={data} onChange={e => setData(e.target.value)} />
        </label>
        <label className="campo largo">Desvio
          <input type="text" value={texto} placeholder="Ex.: 4 furos fora de posição, chapa P826 com empeno" onChange={e => setTexto(e.target.value)} />
        </label>
        <button className="btn" type="submit" disabled={!texto.trim()}>Registrar</button>
      </form>
      {comDesvio.length === 0 && <div className="vazio">Nenhum desvio registrado {secoes.length > 1 ? 'nestas seções' : 'nesta seção'}.</div>}
      {comDesvio.map(s => (
        <div key={s.id} className="bloco">
          <h3>{s.nome} <span className="mu">· {plural(estado.desvios[s.id].length, 'desvio', 'desvios')}</span></h3>
          <ul className="desvios">
            {estado.desvios[s.id].map(d => (
              <li key={d.id}>
                <span className="mu dt">{dataBR(d.data)}</span>
                <span className="tx">{d.texto}</span>
                <button className="remover" aria-label={`Remover desvio de ${dataBR(d.data)}`} onClick={() => removerDesvio(s.id, d.id)}>Remover</button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}

/** Abre a chapa no Modelo 3D, com a seção dela aberta e a ficha selecionada. */
function abrirNo3D(id: string) {
  const st = useApp.getState()
  st.irPagina('modelo')
  st.enviar({ tipo: 'irPara', secaoId: SECAO_DE[id].id })
  st.selecionar(id)
}

function baixar(nome: string, texto: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([texto], { type: tipo }))
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const ORDEM: Status[] = ['substituida', 'concluida']

/**
 * Histórico diário: uma linha por dia com as chapas terminadas naquele dia (substituídas,
 * reparadas, trocadas) e o acumulado. Baixa como CSV para planilha.
 */
function Historico({ chapas, mostrarSecao, nomeEscopo }: { chapas: Chapa[]; mostrarSecao: boolean; nomeEscopo: string }) {
  const vagao = useVagao()
  const estado = useApp(s => s.estado)
  const [soSubst, setSoSubst] = useState(false)
  const reparo = chapas.some(c => SECAO_DE[c.id].acao === 'reparo')
  const troca = chapas.some(c => SECAO_DE[c.id].acao === 'troca')
  const filtrar = soSubst && reparo
  const dias = useMemo(() => {
    const ds = historicoDiario(chapas, estado)
      .map(d => ({ ...d, itens: (filtrar ? d.itens.filter(i => i.status === 'substituida') : d.itens)
        .sort((a, b) => ORDEM.indexOf(a.status) - ORDEM.indexOf(b.status)) }))
      .filter(d => d.itens.length)
    let acumulado = ds.reduce((n, d) => n + d.itens.length, 0)
    return ds.map(d => { const r = { ...d, acumulado }; acumulado -= d.itens.length; return r })
  }, [chapas, estado, filtrar])
  const conta = (itens: (typeof dias)[number]['itens'], st: Status, acao: Acao) =>
    itens.filter(i => i.status === st && SECAO_DE[i.chapa.id].acao === acao).length

  const baixarCSV = () => {
    const linhas: (string | number)[][] = [['Data', 'Chapa', 'Seção', 'Modelo', 'Resultado', 'Comentário']]
    for (const d of [...dias].reverse())
      for (const { chapa, status } of d.itens) {
        const sec = SECAO_DE[chapa.id]
        linhas.push([dataBR(d.data), chapa.id, sec.nome, chapa.modelo, rotuloStatus(status, sec.acao), registro(estado, chapa.id).obs])
      }
    const escopo = nomeEscopo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    // BOM: o Excel abre o UTF-8 com os acentos certos
    baixar(`historico-${vagao.carro}-${escopo}-${hojeISO()}.csv`, '\ufeff' + csv(linhas), 'text/csv;charset=utf-8')
  }

  return (
    <section className="painel-g">
      <div className="cab-g">
        <div>
          <h2>Histórico diário · {nomeEscopo}</h2>
          <span className="mu">Avanço em % do total de {chapas.length} chapas{filtrar ? ' (contando só as substituídas)' : ''}</span>
        </div>
        <div className="acoes-g">
          {reparo && <label className="chk"><input type="checkbox" checked={soSubst} onChange={e => setSoSubst(e.target.checked)} /> Só substituídas</label>}
          <button className="btn" onClick={baixarCSV} disabled={!dias.length}>Baixar CSV</button>
        </div>
      </div>
      {dias.length === 0 ? (
        <div className="vazio">{filtrar ? 'Nenhuma chapa substituída ainda.' : 'Nenhuma chapa terminada ainda.'} O histórico usa a data de conclusão marcada na ficha de cada chapa.</div>
      ) : (
        <div className="tabela-rolagem">
          <table className="tabela historico">
            <thead>
              <tr>
                <th>Data</th>
                {reparo && !filtrar && <th className="num">Substituídas</th>}
                {reparo && !filtrar && <th className="num">Reparadas</th>}
                {troca && !filtrar && <th className="num">Trocadas</th>}
                <th className="num">{filtrar ? 'Substituídas no dia' : 'No dia'}</th>
                <th className="num">Avanço do dia</th>
                <th className="num">Acumulado</th>
                <th className="num">Avanço acumulado</th>
                <th>Chapas</th>
              </tr>
            </thead>
            <tbody>
              {dias.map(d => (
                <tr key={d.data}>
                  <td className="num">{dataBR(d.data)}</td>
                  {reparo && !filtrar && <td className="num">{conta(d.itens, 'substituida', 'reparo')}</td>}
                  {reparo && !filtrar && <td className="num">{conta(d.itens, 'concluida', 'reparo')}</td>}
                  {troca && !filtrar && <td className="num">{conta(d.itens, 'concluida', 'troca')}</td>}
                  <td className="num"><b>{d.itens.length}</b></td>
                  <td className="num">{pctBR(d.itens.length, chapas.length)}</td>
                  <td className="num">{d.acumulado}</td>
                  <td className="num"><b>{pctBR(d.acumulado, chapas.length)}</b></td>
                  <td>
                    <ul className="chips">
                      {d.itens.map(({ chapa, status }) => {
                        const sec = SECAO_DE[chapa.id]
                        return (
                          <li key={chapa.id}>
                            <button className="chip" onClick={() => abrirNo3D(chapa.id)}
                              title={`${rotuloStatus(status, sec.acao)}${mostrarSecao ? ` · ${sec.nome}` : ''} · ${chapa.modelo} — abrir no Modelo 3D`}>
                              <i className="dot" style={{ background: corStatus(status, sec.acao) }} />{chapa.id}
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

/** Resultado e comentário de cada chapa (observação da ficha). Clique na chapa abre no 3D. */
function Comentarios({ chapas, mostrarSecao }: { chapas: Chapa[]; mostrarSecao: boolean }) {
  const estado = useApp(s => s.estado)
  const [todas, setTodas] = useState(false)
  const linhas = chapas.filter(c => {
    const r = registro(estado, c.id)
    return r.obs.trim() || (todas && r.status !== 'pendente')
  })
  return (
    <section className="painel-g">
      <div className="cab-g">
        <h2>Resultados e comentários das chapas</h2>
        <label className="chk"><input type="checkbox" checked={todas} onChange={e => setTodas(e.target.checked)} /> Incluir chapas trabalhadas sem comentário</label>
      </div>
      {linhas.length === 0 ? (
        <div className="vazio">Nenhuma chapa com comentário. Escreva na observação da ficha da chapa (no Modelo 3D).</div>
      ) : (
        <div className="tabela-rolagem">
          <table className="tabela">
            <thead><tr><th>Chapa</th>{mostrarSecao && <th>Seção</th>}<th>Modelo</th><th>Resultado</th><th>Data</th><th>Comentário</th></tr></thead>
            <tbody>
              {linhas.map(c => {
                const r = registro(estado, c.id)
                const sec = SECAO_DE[c.id]
                return (
                  <tr key={c.id}>
                    <td><button className="link" onClick={() => abrirNo3D(c.id)}>{c.id}</button></td>
                    {mostrarSecao && <td>{sec.nome}</td>}
                    <td>{CHAPA_POR_ID[c.id].modelo}</td>
                    <td><span className="st"><i className="dot" style={{ background: corStatus(r.status, sec.acao) }} />{rotuloStatus(r.status, sec.acao)}</span></td>
                    <td className="num">{feita(r.status) ? dataBR(r.data) : '—'}</td>
                    <td className="obs-cel">{r.obs || <span className="mu">—</span>}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
