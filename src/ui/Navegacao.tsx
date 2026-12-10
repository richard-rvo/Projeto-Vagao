import { useApp, useVagao } from '../app/store'
import { VAGOES } from '../dados/vagoes'
import { GRUPOS } from './formatos'

/** Topo do painel: página (3D ou gráficos), vagão e seção. A seção escolhida vale nas duas páginas. */
export function Navegacao() {
  const vagao = useVagao()
  const pagina = useApp(s => s.pagina)
  const nav = useApp(s => s.nav)
  const { enviar, irPagina, trocarVagao } = useApp.getState()
  const secaoId = nav.nivel === 'secao' ? nav.secaoId ?? '' : ''

  const escolherSecao = (id: string) => {
    if (id) enviar({ tipo: 'irPara', secaoId: id })
    else if (nav.nivel === 'secao') enviar({ tipo: 'voltar' })
  }

  return (
    <nav className="navegacao" aria-label="Navegação">
      <div className="abas" role="group" aria-label="Página">
        <button aria-pressed={pagina === 'modelo'} onClick={() => irPagina('modelo')}>Modelo 3D</button>
        <button aria-pressed={pagina === 'graficos'} onClick={() => irPagina('graficos')}>Gráficos</button>
      </div>
      <label className="campo" htmlFor="sel-vagao">Vagão
        <select id="sel-vagao" value={vagao.id} onChange={e => trocarVagao(e.target.value)}>
          {VAGOES.map(v => <option key={v.id} value={v.id}>{v.nome}</option>)}
        </select>
      </label>
      <div className="mu escopo">{vagao.escopo}</div>
      <label className="campo" htmlFor="sel-secao">Seção
        <select id="sel-secao" value={secaoId} onChange={e => escolherSecao(e.target.value)}>
          <option value="">{pagina === 'graficos' ? 'Todas as seções' : 'Carro inteiro'}</option>
          {GRUPOS.map(([g, nome]) => {
            const secoes = vagao.secoes.filter(s => s.grupo === g)
            return secoes.length ? (
              <optgroup key={g} label={nome}>
                {secoes.map(s => <option key={s.id} value={s.id}>{s.nome}</option>)}
              </optgroup>
            ) : null
          })}
        </select>
      </label>
    </nav>
  )
}
