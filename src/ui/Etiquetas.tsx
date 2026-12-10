import { useMemo } from 'react'
import { SECAO_DE, useApp, useVagao } from '../app/store'
import { VAGOES, vagaoAberto } from '../dados/vagoes'
import { progresso, progressoPorSecao } from '../dominio/progresso'

/**
 * Etiquetas DOM sobre a cena (posição: cena/Efeitos.tsx): no nível "geral", o nome e o % de cada
 * vagão; no nível "carro", o nome e o % de cada seção do vagão aberto.
 */
export function Etiquetas() {
  const vagao = useVagao()
  const estado = useApp(s => s.estado)
  const outros = useApp(s => s.outros)
  const nivel = useApp(s => s.nav.nivel)
  const hover = useApp(s => s.hover)
  const hoverVagao = useApp(s => s.hoverVagao)
  const p = useMemo(() => progressoPorSecao(vagao.chapas, estado), [vagao, estado])
  const pVagoes = useMemo(() => Object.fromEntries(VAGOES.map(v => {
    const e = v.id === vagao.id ? estado : outros[v.id]
    return [v.id, e ? progresso(vagaoAberto(v, e).chapas, e).pct : 0]
  })), [vagao, estado, outros])
  const secaoHover = hover ? SECAO_DE[hover]?.id : null
  const vis = nivel === 'carro'
  return (
    <div className="tags" aria-hidden>
      {VAGOES.map(v => (
        <div key={v.id} id={`tag-${v.id}`} className={'tag tag-vagao' + (nivel === 'geral' ? ' vis' : '')
          + (hoverVagao === v.id ? ' on' : '') + (v.id === vagao.id ? ' atual' : '')}>
          {v.nome}<b>{pVagoes[v.id]}%</b>
          <small>{v.id === vagao.id ? 'aberto' : 'clique para abrir'}</small>
        </div>
      ))}
      {vagao.secoes.map((s, i) => (
        <div key={s.id} id={`tag-${s.id}`} className={'tag' + (vis ? ' vis' : '') + (secaoHover === s.id ? ' on' : '')}
          style={{ transitionDelay: vis ? `${i * 40}ms` : '0ms' }}>
          {s.nome}<b>{p[s.id].pct}%</b>
        </div>
      ))}
    </div>
  )
}
