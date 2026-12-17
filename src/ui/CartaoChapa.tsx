import { useEffect, useRef, type CSSProperties } from 'react'
import { CHAPA_POR_ID, SECAO_DE, useApp, useMarcas, useTrava } from '../app/store'
import { feita, registro } from '../dominio/estado'
import { rotuloStatus, statusDa } from '../dominio/progresso'
import { corStatus, dataBR } from './formatos'

function Info({ id }: { id: string }) {
  const marcas = useMarcas()
  const c = CHAPA_POR_ID[id]
  const sec = SECAO_DE[id]
  const r = registro(marcas, id)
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
  const marcas = useMarcas()
  const trava = useTrava()
  const { definirStatus, definirData, definirObs, selecionar } = useApp.getState()
  if (!id) return null
  const sec = SECAO_DE[id]
  const r = registro(marcas, id)
  return (
    <div className="ficha" role="dialog" aria-label={`Chapa ${id}`}>
      <div className="fh">
        <div><div className="cid">{id}</div><div className="mu">Modelo {CHAPA_POR_ID[id].modelo} · {sec.nome}</div></div>
        <button className="fechar" aria-label="Fechar" onClick={() => selecionar(null)}>×</button>
      </div>
      <div className={'seg' + (statusDa(sec.acao).length > 3 ? ' quatro' : '')} role="group" aria-label="Status">
        {statusDa(sec.acao).map((s, i) => (
          // texto claro + ponto na cor do status: o aço escuro da substituída não serve como cor de texto
          <button key={s} aria-pressed={r.status === s} style={{ '--c': corStatus(s, sec.acao) } as CSSProperties} onClick={() => definirStatus(id, s)}>
            <kbd>{i + 1}</kbd> <i className="dot" style={{ background: corStatus(s, sec.acao) }} /> {rotuloStatus(s, sec.acao)}
          </button>
        ))}
      </div>
      <label htmlFor="ficha-data">Data da conclusão
        <input id="ficha-data" type="date" min="2020-01-01" max="2099-12-31" value={r.data ?? ''} disabled={!feita(r.status)}
          {...trava} onChange={e => definirData(id, e.target.value)} />
      </label>
      <label htmlFor="ficha-obs" className="col">Observação
        <textarea id="ficha-obs" rows={2} maxLength={500} value={r.obs} placeholder="Ex.: furo ovalizado, fixação trocada, desvio encontrado"
          {...trava} onChange={e => definirObs(id, e.target.value)} />
      </label>
    </div>
  )
}
