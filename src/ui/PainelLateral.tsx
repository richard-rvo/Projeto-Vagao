import { useMemo, useState } from 'react'
import { CHAPAS, SECAO_DE, useApp, type Filtro } from '../app/store'
import { SECOES } from '../dados/secoes'
import { registro } from '../dominio/estado'
import { progresso, progressoPorSecao, rotuloStatus, type Progresso } from '../dominio/progresso'
import type { Grupo } from '../dominio/tipos'
import { Backup } from './Backup'
import { corStatus, dataBR } from './formatos'

const GRUPOS: [Grupo, string][] = [['frente', 'Frente'], ['lados', 'Lados'], ['fundo', 'Chapas de fundo']]
const FILTROS: [Filtro, string][] = [['todas', 'Todas'], ['pendente', 'Pendentes'], ['em-andamento', 'Em andamento'], ['concluida', 'Concluídas']]
const MAX_LISTA = 80

function Barra({ p }: { p: Progresso }) {
  const w = (n: number) => `${p.total ? (n / p.total) * 100 : 0}%`
  return (
    <span className="bar" aria-hidden>
      <i style={{ width: w(p.concluidas), background: 'var(--ok)' }} />
      <i style={{ width: w(p.emAndamento), background: 'var(--am)' }} />
    </span>
  )
}

export function PainelLateral() {
  const estado = useApp(s => s.estado)
  const nav = useApp(s => s.nav)
  const filtro = useApp(s => s.filtro)
  const { enviar, selecionar, setFiltro } = useApp.getState()
  const [busca, setBusca] = useState('')

  const total = useMemo(() => progresso(CHAPAS, estado), [estado])
  const porSecao = useMemo(() => progressoPorSecao(CHAPAS, estado), [estado])
  const termo = busca.trim().toUpperCase()
  const lista = useMemo(() => {
    if (!termo && filtro === 'todas') return null
    return CHAPAS.filter(c => (filtro === 'todas' || registro(estado, c.id).status === filtro)
      && (!termo || c.id.includes(termo) || c.modelo.includes(termo) || c.modelo === 'P' + termo))
  }, [termo, filtro, estado])

  const abrirChapa = (id: string) => {
    enviar({ tipo: 'irPara', secaoId: SECAO_DE[id].id })
    selecionar(id)
  }

  return (
    <aside className="painel">
      <h2>Progresso geral</h2>
      <div className="big">{total.concluidas} <small>/ {total.total} · {total.pct}%</small></div>
      <Barra p={total} />
      {total.emAndamento > 0 && <div className="mu">{total.emAndamento} em andamento</div>}
      <div className="leg">
        <span className="st"><i className="dot" style={{ background: 'var(--em)' }} />Pendente</span>
        <span className="st"><i className="dot" style={{ background: 'var(--am)' }} />Em andamento</span>
        <span className="st"><i className="dot" style={{ background: 'var(--ok)' }} />Trocada</span>
        <span className="st"><i className="dot" style={{ background: 'var(--rp)' }} />Reparada (fundo)</span>
      </div>

      <div className="busca">
        <label htmlFor="busca" className="sr">Buscar chapa</label>
        <input id="busca" type="search" placeholder="Buscar por ID ou modelo (ex.: 831)" value={busca} onChange={e => setBusca(e.target.value)} />
        <div className="filtros" role="group" aria-label="Filtrar por status">
          {FILTROS.map(([f, nome]) => (
            <button key={f} aria-pressed={filtro === f} onClick={() => setFiltro(f)}>{nome}</button>
          ))}
        </div>
      </div>

      {lista ? (
        <div className="lista">
          <div className="mu">{lista.length} chapa{lista.length === 1 ? '' : 's'}{lista.length > MAX_LISTA ? ` · mostrando ${MAX_LISTA}` : ''}</div>
          {lista.slice(0, MAX_LISTA).map(c => {
            const r = registro(estado, c.id)
            const sec = SECAO_DE[c.id]
            return (
              <button key={c.id} className="item" onClick={() => abrirChapa(c.id)}>
                <i className="dot" style={{ background: corStatus(r.status, sec.acao) }} />
                <span className="nm">{c.id}<span className="mu"> · {c.modelo}</span></span>
                <span className="mu dt">{r.status === 'concluida' ? dataBR(r.data) : rotuloStatus(r.status, sec.acao)}</span>
              </button>
            )
          })}
          {lista.length === 0 && <div className="mu">Nenhuma chapa encontrada.</div>}
        </div>
      ) : GRUPOS.map(([g, nome]) => (
        <div key={g} className="grp">
          <h3>{nome}</h3>
          {SECOES.filter(s => s.grupo === g).map(s => {
            const p = porSecao[s.id]
            return (
              <button key={s.id} className={'row' + (nav.secaoId === s.id ? ' on' : '')} onClick={() => enviar({ tipo: 'irPara', secaoId: s.id })}>
                <span>{s.nome}</span><span className="num">{p.concluidas}/{p.total}</span>
                <Barra p={p} />
              </button>
            )
          })}
        </div>
      ))}
      <Backup />
    </aside>
  )
}
