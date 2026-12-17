import { useMemo, useState } from 'react'
import { SECAO_DE, useApp, useTrava } from '../app/store'
import { plano } from '../dados/cronograma'
import { VAGAO_POR_ID, VAGOES } from '../dados/vagoes'
import { hojeISO } from '../dominio/estado'
import { linhasRegistro, type LinhaRegistro } from '../dominio/registro'
import { DiaRegistro } from './DiaRegistro'
import { EditorRegistro } from './EditorRegistro'
import { dataBR } from './formatos'
import './registro.css'

const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
const curto = (id: string) => id.replace(/^FUNDO-/, '')

function abrirChapa(vagaoId: string, id: string) {
  const st = useApp.getState()
  st.verVagao(vagaoId)
  st.irPagina('modelo')
  st.enviar({ tipo: 'irPara', secaoId: SECAO_DE[id].id })
  st.selecionar(id)
}

/** Tabela geral dos dois vagões: o que foi reparado em cada dia e o que houve (emergências etc.). */
export function Registro() {
  const dados = useApp(s => s.dados)
  const { definirDia } = useApp.getState()
  const trava = useTrava()
  // null = fechado; { linha: null } = novo registro
  const [editando, setEditando] = useState<{ linha: LinhaRegistro | null } | null>(null)
  const hoje = hojeISO()
  const reparo = useMemo(() => Object.fromEntries(VAGOES.map(v => [v.id, plano(v.id).dias])), [])
  const linhas = useMemo(() => linhasRegistro(dados, reparo, hoje), [dados, reparo, hoje])
  return (
    <main className="registro">
      <header>
        <div>
          <h1>Chapas por dia</h1>
          <p className="mu">Tudo o que foi reparado em cada dia, nos dois vagões, e o que aconteceu. Para lançar um dia que passou ou corrigir uma linha, use “Novo registro” ou “Editar”.</p>
        </div>
        <div className="novo-e-dia">
          <button className="btn primario" onClick={() => setEditando({ linha: null })}>Novo registro</button>
          <DiaRegistro />
        </div>
      </header>
      <div className="rolagem">
        <table>
          <colgroup><col className="c-dia" /><col className="c-vagao" /><col className="c-chapas" /><col /><col className="c-acoes" /></colgroup>
          <thead><tr><th>Dia</th><th>Vagão</th><th>Chapas</th><th className="texto">Ocorrências</th><th>Ações</th></tr></thead>
          <tbody>
            {linhas.map(l => (
              <tr key={l.dia + l.vagaoId} className={l.dia === hoje ? 'hoje' : ''} data-vagao={l.vagaoId}>
                <td>{dataBR(l.dia).slice(0, 5)} <small>{SEMANA[new Date(l.dia + 'T12:00:00').getDay()]}</small></td>
                <td><span className="vagao">{VAGAO_POR_ID[l.vagaoId].nome}</span></td>
                <td>
                  <b>{l.chapas.length || '—'}</b>
                  {l.chapas.length > 0 && <small> {l.chapas.length === 1 ? 'chapa' : 'chapas'}</small>}
                  <div className="ids">
                    {l.chapas.map(id => <button key={id} title={id} onClick={() => abrirChapa(l.vagaoId, id)}>{curto(id)}</button>)}
                  </div>
                </td>
                <td className="texto">
                  <textarea rows={1} maxLength={500} key={l.texto} defaultValue={l.texto} placeholder="Anotar o que houve" aria-label={`Ocorrências de ${VAGAO_POR_ID[l.vagaoId].nome} em ${dataBR(l.dia)}`} {...trava}
                    onBlur={e => { const t = e.target.value.trim(); if (t !== l.texto) definirDia(l.dia, { desvio: t }, l.vagaoId) }} />
                </td>
                <td className="acoes">
                  <button className="btn" onClick={() => setEditando({ linha: l })}>Editar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editando && <EditorRegistro key={editando.linha ? editando.linha.dia + editando.linha.vagaoId : 'novo'} inicial={editando.linha} onFechar={() => setEditando(null)} />}
    </main>
  )
}
