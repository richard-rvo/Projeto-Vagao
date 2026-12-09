import { useEffect, useRef } from 'react'
import { CHAPA_POR_ID, SECAO_DE, useApp } from '../app/store'
import { registro } from '../dominio/estado'
import { rotuloStatus } from '../dominio/progresso'
import type { Status } from '../dominio/tipos'
import { corStatus, dataBR } from './formatos'

const STATUS: Status[] = ['pendente', 'em-andamento', 'concluida']

function Info({ id }: { id: string }) {
  const estado = useApp(s => s.estado)
  const c = CHAPA_POR_ID[id]
  const sec = SECAO_DE[id]
  const r = registro(estado, id)
  return (
    <>
      <div className="cid">{id}</div>
      <div className="mu">Modelo {c.modelo} · {sec.nome}</div>
      <div className="st">
        <i className="dot" style={{ background: corStatus(r.status, sec.acao) }} />
        {rotuloStatus(r.status, sec.acao)}{r.data ? ` em ${dataBR(r.data)}` : ''}
      </div>
      {r.obs && <div className="mu obs">{r.obs}</div>}
    </>
  )
}

/** Cartão que segue o cursor ao passar sobre uma chapa (só com a seção aberta). */
export function CartaoHover() {
  const ref = useRef<HTMLDivElement>(null)
  const hover = useApp(s => s.hover)
  const nivel = useApp(s => s.nav.nivel)
  useEffect(() => {
    const mover = (e: PointerEvent) => {
      const el = ref.current
      if (!el?.parentElement) return
      const b = el.parentElement.getBoundingClientRect()
      const x = Math.min(e.clientX - b.left + 16, b.width - el.offsetWidth - 8)
      const y = Math.min(e.clientY - b.top + 16, b.height - el.offsetHeight - 8)
      el.style.transform = `translate(${x}px, ${y}px)`
    }
    addEventListener('pointermove', mover)
    return () => removeEventListener('pointermove', mover)
  }, [])
  const visivel = nivel === 'secao' && hover !== null
  return <div ref={ref} className="cartao" hidden={!visivel}>{visivel && <Info id={hover} />}</div>
}

/** Ficha fixa da chapa selecionada: status, data e observação. */
export function FichaChapa() {
  const id = useApp(s => s.selecionada)
  const estado = useApp(s => s.estado)
  const { definirStatus, definirData, definirObs, selecionar } = useApp.getState()
  if (!id) return null
  const sec = SECAO_DE[id]
  const r = registro(estado, id)
  return (
    <div className="ficha" role="dialog" aria-label={`Chapa ${id}`}>
      <div className="fh">
        <div><div className="cid">{id}</div><div className="mu">Modelo {CHAPA_POR_ID[id].modelo} · {sec.nome}</div></div>
        <button className="fechar" aria-label="Fechar" onClick={() => selecionar(null)}>×</button>
      </div>
      <div className="seg" role="group" aria-label="Status">
        {STATUS.map((s, i) => (
          <button key={s} aria-pressed={r.status === s} style={{ color: corStatus(s, sec.acao) }} onClick={() => definirStatus(id, s)}>
            <kbd>{i + 1}</kbd> {rotuloStatus(s, sec.acao)}
          </button>
        ))}
      </div>
      <label htmlFor="ficha-data">Data da conclusão
        <input id="ficha-data" type="date" min="2020-01-01" max="2099-12-31" value={r.data ?? ''} disabled={r.status !== 'concluida'}
          onChange={e => e.target.value && definirData(id, e.target.value)} />
      </label>
      <label htmlFor="ficha-obs" className="col">Observação
        <textarea id="ficha-obs" rows={2} value={r.obs} placeholder="Ex.: furo ovalizado, fixação trocada"
          onChange={e => definirObs(id, e.target.value)} />
      </label>
    </div>
  )
}
