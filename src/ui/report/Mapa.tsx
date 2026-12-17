import type { CSSProperties } from 'react'
import { SECAO_DE, useApp, useMarcas, useVagao } from '../../app/store'
import { FASES } from '../../dados/cronograma'
import { foraDoReport } from '../../dados/secoes'
import { COLUNA_SEQ } from '../../dados/sequencia'
import { registro } from '../../dominio/estado'
import { rotuloStatus } from '../../dominio/progresso'
import type { Chapa } from '../../dominio/tipos'
import { corStatus, dataBR } from '../formatos'

/** Borda superior do fundo: chapas largas, cada uma ocupa 2 colunas do piso (como no 3D). */
const SUBS: Record<string, string> = { SUP: 'superior', INF: 'inferior' }
const borda = (c: Chapa) => SECAO_DE[c.id].grupo === 'fundo' && c.linha === 1
const colunas = (cs: Chapa[]) => Math.max(...cs.map(c => (borda(c) ? c.coluna * 2 : c.coluna)))

/**
 * Mapa das chapas do escopo, na mesma estrutura do 3D: o fundo é um piso só, com as seções lado a
 * lado; as demais, uma grade cada. Clicar numa chapa abre ela no 3D.
 */
export function Mapa({ vagaoId }: { vagaoId: string }) {
  const vagao = useVagao(vagaoId)
  const escopo = new Set(FASES.filter(f => f.vagaoId === vagao.id).flatMap(f => f.secoes))
  const blocos = new Map<string, Chapa[]>()
  for (const c of vagao.chapas) {
    if (!escopo.has(c.secaoId)) continue
    const k = c.secaoId + (c.subId ? '|' + c.subId : '')
    blocos.set(k, [...(blocos.get(k) ?? []), c])
  }
  const todos = [...blocos.values()]
  const fundos = todos.filter(cs => SECAO_DE[cs[0].id].grupo === 'fundo')
  const outros = todos.filter(cs => SECAO_DE[cs[0].id].grupo !== 'fundo')
  const nome = (cs: Chapa[]) => SECAO_DE[cs[0].id].nome
  const grade = (cs: Chapa[]) => (
    <div className="grade-chapas" style={{ gridTemplateColumns: `repeat(${colunas(cs)}, minmax(0, 1fr))` }}>
      {cs.map(c => <Celula key={c.id} c={c} vagaoId={vagao.id} />)}
    </div>
  )
  const temTroca = outros.length > 0
  // cada seção vira um bloco (galeria: superior sobre inferior); a frente segue os 3 módulos do vagão
  const secoes = (grupo: string) => {
    const porSecao = new Map<string, Chapa[][]>()
    for (const cs of outros) if (SECAO_DE[cs[0].id].grupo === grupo) porSecao.set(cs[0].secaoId, [...(porSecao.get(cs[0].secaoId) ?? []), cs])
    return [...porSecao.values()]
  }
  const bloco = (partes: Chapa[][], lugar?: CSSProperties) => (
    <div key={partes[0][0].secaoId} className="secao" style={lugar}>
      <h3>{nome(partes[0])}</h3>
      {partes.map(cs => (
        <div key={cs[0].subId ?? ''}>
          {partes.length > 1 && <h4>{SUBS[cs[0].subId ?? ''] ?? cs[0].subId}</h4>}
          {grade(cs)}
        </div>
      ))}
    </div>
  )
  const frente = secoes('frente'), lados = secoes('lados')
  const modulo = (partes: Chapa[][]) => Number(partes[0][0].secaoId.slice(-2))

  return (
    <section className="mapa">
      <h2>Mapa de chapas {fundos.length > 0 && <small>fundo executado por coluna, de 1 a 20</small>}</h2>
      <div className="piso" style={{ gridTemplateColumns: fundos.map(cs => `${colunas(cs)}fr`).join(' ') }}>
        {fundos.map(cs => <h3 key={'n' + cs[0].id}>{nome(cs)}</h3>)}
        {fundos.map(cs => <div key={cs[0].id}>{grade(cs)}</div>)}
      </div>
      {temTroca && (
        <div className="outras">
          {frente.length > 0 && (
            <div className="frente" style={{ gridTemplateColumns: `repeat(${Math.max(...frente.map(modulo))}, minmax(0, 1fr))` }}>
              {frente.map(p => bloco(p, { gridColumn: modulo(p), gridRow: p[0][0].secaoId.startsWith('GALERIA') ? 1 : 2 }))}
            </div>
          )}
          {lados.length > 0 && <div className="lados">{lados.map(p => bloco(p))}</div>}
        </div>
      )}
      <p className="legenda">
        <span><i className="cor" style={{ background: 'var(--ln)' }} />A executar</span>
        <span><i className="cor" style={{ background: 'var(--am)' }} />Em andamento</span>
        {temTroca && <span><i className="cor" style={{ background: 'var(--ok)' }} />Trocada</span>}
        <span><i className="cor" style={{ background: 'var(--rp)' }} />Reparada</span>
        <span><i className="cor" style={{ background: 'var(--sb)' }} />Substituída</span>
        <span><i className="cor fora" />Fora do escopo</span>
      </p>
    </section>
  )
}

function Celula({ c, vagaoId }: { c: Chapa; vagaoId: string }) {
  const marcas = useMarcas(vagaoId)
  const sec = SECAO_DE[c.id]
  const reg = registro(marcas, c.id)
  const fora = foraDoReport(c)
  const larga = borda(c)
  const situacao = fora ? 'fora do escopo' : rotuloStatus(reg.status, sec.acao) + (reg.data ? ` em ${dataBR(reg.data)}` : '')
  const abrir = () => {
    const st = useApp.getState()
    st.trocarVagao(vagaoId)
    st.irPagina('modelo')
    st.enviar({ tipo: 'irPara', secaoId: sec.id })
    st.selecionar(c.id)
  }
  return (
    <button className={'chapa' + (fora ? ' fora' : '') + (larga ? ' larga' : '') + (reg.status === 'substituida' ? ' escura' : '')}
      style={{
        gridRow: c.linha,
        gridColumn: larga ? `${c.coluna * 2 - 1} / span 2` : c.coluna,
        background: fora ? undefined : reg.status === 'pendente' ? 'var(--ln)' : corStatus(reg.status, sec.acao),
      }}
      title={`${c.id} · ${situacao}`} aria-label={`${c.id}: ${situacao}`} onClick={abrir}>
      {larga && COLUNA_SEQ[c.id]}
    </button>
  )
}
