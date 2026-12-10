import { useMemo, useState } from 'react'
import { SECAO_DE, useApp, useVagao, type Filtro } from '../app/store'
import { feita, registro } from '../dominio/estado'
import { progresso, progressoPorSecao, rotuloStatus, type Progresso } from '../dominio/progresso'
import { Backup } from './Backup'
import { GRUPOS, corStatus, dataBR, passaFiltro } from './formatos'
import { Navegacao } from './Navegacao'

const FILTROS: [Filtro, string][] = [['todas', 'Todas'], ['pendente', 'Pendentes'], ['em-andamento', 'Em andamento'],
  ['concluida', 'Concluídas'], ['substituida', 'Substituídas']]
const MAX_LISTA = 80

/** Barra fina: terminadas (aço claro), substituídas (aço escuro), em andamento (âmbar). */
export function Barra({ p, cor = 'var(--ok)' }: { p: Progresso; cor?: string }) {
  const w = (n: number) => `${p.total ? (n / p.total) * 100 : 0}%`
  return (
    <span className="bar" aria-hidden>
      <i style={{ width: w(p.concluidas - p.substituidas), background: cor }} />
      <i style={{ width: w(p.substituidas), background: 'var(--sb)' }} />
      <i style={{ width: w(p.emAndamento), background: 'var(--am)' }} />
    </span>
  )
}

export function Legenda({ troca, reparo }: { troca: boolean; reparo: boolean }) {
  return (
    <div className="leg">
      <span className="st"><i className="dot" style={{ background: 'var(--em)' }} />Pendente</span>
      <span className="st"><i className="dot" style={{ background: 'var(--am)' }} />Em andamento</span>
      {troca && <span className="st"><i className="dot" style={{ background: 'var(--ok)' }} />Trocada</span>}
      {reparo && <span className="st"><i className="dot" style={{ background: 'var(--rp)' }} />Reparada</span>}
      {reparo && <span className="st"><i className="dot" style={{ background: 'var(--sb)' }} />Substituída</span>}
    </div>
  )
}

export function PainelLateral() {
  const vagao = useVagao()
  const estado = useApp(s => s.estado)
  const nav = useApp(s => s.nav)
  const filtro = useApp(s => s.filtro)
  const { enviar, selecionar, setFiltro, irPagina } = useApp.getState()
  const [busca, setBusca] = useState('')

  const total = useMemo(() => progresso(vagao.chapas, estado), [vagao, estado])
  const porSecao = useMemo(() => progressoPorSecao(vagao.chapas, estado), [vagao, estado])
  const termo = busca.trim().toUpperCase()
  const lista = useMemo(() => {
    if (!termo && filtro === 'todas') return null
    return vagao.chapas.filter(c => passaFiltro(registro(estado, c.id).status, filtro)
      && (!termo || c.id.includes(termo) || c.modelo.includes(termo) || c.modelo === 'P' + termo))
  }, [vagao, termo, filtro, estado])
  const temTroca = vagao.secoes.some(s => s.acao === 'troca')
  const temReparo = vagao.secoes.some(s => s.acao === 'reparo')

  const abrirChapa = (id: string) => {
    irPagina('modelo')
    enviar({ tipo: 'irPara', secaoId: SECAO_DE[id].id })
    selecionar(id)
  }

  return (
    <aside className="painel">
      <Navegacao />
      <h2>Progresso · {vagao.nome}</h2>
      <div className="big">{total.concluidas} <small>/ {total.total} · {total.pct}%</small></div>
      <Barra p={total} cor={temTroca ? 'var(--ok)' : 'var(--rp)'} />
      {(total.emAndamento > 0 || total.substituidas > 0) && (
        <div className="mu">
          {[total.emAndamento && `${total.emAndamento} em andamento`, total.substituidas && `${total.substituidas} substituída${total.substituidas === 1 ? '' : 's'}`]
            .filter(Boolean).join(' · ')}
        </div>
      )}
      <Legenda troca={temTroca} reparo={temReparo} />

      <div className="busca">
        <label htmlFor="busca" className="sr">Buscar chapa</label>
        <input id="busca" type="search" placeholder="Buscar por ID ou modelo (ex.: 826)" value={busca} onChange={e => setBusca(e.target.value)} />
        <div className="filtros" role="group" aria-label="Filtrar por status">
          {FILTROS.filter(([f]) => f !== 'substituida' || temReparo).map(([f, nome]) => (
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
                <span className="mu dt">{feita(r.status) ? dataBR(r.data) : rotuloStatus(r.status, sec.acao)}</span>
              </button>
            )
          })}
          {lista.length === 0 && <div className="mu">Nenhuma chapa encontrada.</div>}
        </div>
      ) : GRUPOS.filter(([g]) => vagao.secoes.some(s => s.grupo === g)).map(([g, nome]) => (
        <div key={g} className="grp">
          <h3>{nome}</h3>
          {vagao.secoes.filter(s => s.grupo === g).map(s => {
            const p = porSecao[s.id]
            return (
              <button key={s.id} className={'row' + (nav.secaoId === s.id ? ' on' : '')} onClick={() => enviar({ tipo: 'irPara', secaoId: s.id })}>
                <span>{s.nome}</span><span className="num">{p.concluidas}/{p.total}</span>
                <Barra p={p} cor={s.acao === 'reparo' ? 'var(--rp)' : 'var(--ok)'} />
              </button>
            )
          })}
        </div>
      ))}
      <Backup />
    </aside>
  )
}
