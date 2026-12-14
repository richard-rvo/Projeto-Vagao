import { useMemo } from 'react'
import { SECAO_DE, useApp, useVagao } from '../app/store'
import { SECOES } from '../dados/secoes'
import { VAGOES } from '../dados/vagoes'
import { listarChapas } from '../dominio/chapas'
import { Acesso } from './Acesso'
import { GRUPOS, plural } from './formatos'

const CHAPAS_POR_SECAO = Object.fromEntries(SECOES.map(s => [s.id, listarChapas([s]).length]))

/**
 * Liga/desliga as seções do vagão aberto. Desligada, a seção fica só como estrutura no 3D e sai
 * do progresso e dos gráficos; as marcações dela continuam salvas e voltam ao religar.
 */
function ConfigSecoes() {
  const vagao = useVagao()
  const chapas = useApp(s => s.estado.chapas)
  const ligarSecao = useApp(s => s.ligarSecao)
  const marcadas = useMemo(() => {
    const n: Record<string, number> = {}
    for (const id of Object.keys(chapas)) { const s = SECAO_DE[id]?.id; if (s) n[s] = (n[s] ?? 0) + 1 }
    return n
  }, [chapas])

  return (
    <details className="config-secoes">
      <summary>
        <span className="resumo"><span className="mu">Seções:</span> {vagao.escopo}</span>
        <span className="editar">Configurar</span>
      </summary>
      <div className="lista-secoes">
        {GRUPOS.map(([g, nome]) => (
          <fieldset key={g}>
            <legend>{nome}</legend>
            {SECOES.filter(s => s.grupo === g).map(s => {
              const ligada = vagao.secoes.includes(s)
              const ultima = ligada && vagao.secoes.length === 1
              const guardadas = !ligada && marcadas[s.id]
              return (
                <label key={s.id} className="interruptor" title={ultima ? 'O vagão precisa de pelo menos uma seção' : undefined}>
                  <input type="checkbox" role="switch" checked={ligada} disabled={ultima}
                    onChange={e => ligarSecao(s.id, e.target.checked)} />
                  <span className="nome">{s.nome}</span>
                  <span className="mu qtd">
                    {guardadas ? `${plural(guardadas, 'marcação guardada', 'marcações guardadas')}` : plural(CHAPAS_POR_SECAO[s.id], 'chapa', 'chapas')}
                  </span>
                </label>
              )
            })}
          </fieldset>
        ))}
        <p className="mu nota">Seção desligada aparece só como estrutura no 3D e sai do progresso e dos gráficos. As marcações dela ficam guardadas e voltam ao religar.</p>
      </div>
    </details>
  )
}

/** Topo do painel: página (report, 3D ou gráficos), vagão e seção. A seção escolhida vale nas duas páginas. */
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
      {pagina !== 'report' && <Acesso />}
      <div className="abas tres" role="group" aria-label="Página">
        <button aria-pressed={pagina === 'report'} onClick={() => irPagina('report')}>Report</button>
        <button aria-pressed={pagina === 'modelo'} onClick={() => irPagina('modelo')}>Modelo 3D</button>
        <button aria-pressed={pagina === 'graficos'} onClick={() => irPagina('graficos')}>Gráficos</button>
      </div>
      <label className="campo" htmlFor="sel-vagao">Vagão
        <select id="sel-vagao" value={vagao.id} onChange={e => trocarVagao(e.target.value)}>
          {VAGOES.map(v => <option key={v.id} value={v.id}>{v.nome}</option>)}
        </select>
      </label>
      <ConfigSecoes />
      <label className="campo" htmlFor="sel-secao">Seção
        <select id="sel-secao" value={secaoId} onChange={e => escolherSecao(e.target.value)}>
          <option value="">{pagina === 'modelo' ? 'Carro inteiro' : 'Todas as seções'}</option>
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
