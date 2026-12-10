import { useMemo } from 'react'
import { SECAO_DE, useApp, useVagao } from '../app/store'
import { progressoPorSecao } from '../dominio/progresso'

/** Nome e % de cada seção, flutuando sobre o carro no nível "carro" (posição: cena/Efeitos.tsx). */
export function Etiquetas() {
  const vagao = useVagao()
  const estado = useApp(s => s.estado)
  const nivel = useApp(s => s.nav.nivel)
  const hover = useApp(s => s.hover)
  const p = useMemo(() => progressoPorSecao(vagao.chapas, estado), [vagao, estado])
  const secaoHover = hover ? SECAO_DE[hover]?.id : null
  const vis = nivel === 'carro'
  return (
    <div className="tags" aria-hidden>
      {vagao.secoes.map((s, i) => (
        <div key={s.id} id={`tag-${s.id}`} className={'tag' + (vis ? ' vis' : '') + (secaoHover === s.id ? ' on' : '')}
          style={{ transitionDelay: vis ? `${i * 40}ms` : '0ms' }}>
          {s.nome}<b>{p[s.id].pct}%</b>
        </div>
      ))}
    </div>
  )
}
