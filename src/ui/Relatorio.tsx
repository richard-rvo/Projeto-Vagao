import type { CSSProperties } from 'react'
import { useApp } from '../app/store'
import type { Foto3D } from '../cena/captura'
import { FASES, chapasDoReport } from '../dados/cronograma'
import { VAGOES } from '../dados/vagoes'
import { hojeISO } from '../dominio/estado'
import { progresso } from '../dominio/progresso'
import logo from '../assets/arcelormittal.png'
import { dataBR, diaMes } from './formatos'
import { Report } from './report/Report'
import { Contingencia } from './Timeline'
import './relatorio.css'

/** Largura e altura úteis (px) da folha A4 paisagem com margem de 8 mm, menos o cabeçalho da capa. */
const FOLHA = { largura: 1060, altura: 470 }

/**
 * O PDF completo, só para a impressão: 3D com o avanço de cada vagão, timeline da contingência e o
 * report de cada vagão, uma folha para cada.
 */
export function Relatorio({ foto }: { foto: Foto3D | null }) {
  const chapas = useApp(s => s.dados.chapas)
  const zoom = foto ? Math.min(FOLHA.largura / foto.largura, FOLHA.altura / foto.altura) : 1
  return (
    <div className="pdf-tudo" aria-hidden>
      {foto && (
        <div className="pdf-pagina pdf-capa">
          <header>
            <div>
              <h1>Contingência – Vagões 01 e 02</h1>
              <p className="mu">Avanço total de cada vagão · realizado até {dataBR(hojeISO())}</p>
            </div>
            <img className="logo" src={logo} alt="ArcelorMittal" />
          </header>
          <div className="pdf-quadro" style={{ width: foto.largura, height: foto.altura, zoom } as CSSProperties}>
            <img src={foto.img} alt="Vagões 01 e 02 em 3D" />
            <div className="tags">
              {VAGOES.map(v => (
                <div key={v.id} className="tag tag-vagao vis" style={{ left: `${foto.etiquetas[v.id].x * 100}%`, top: `${foto.etiquetas[v.id].y * 100}%`, transform: 'translate(-50%, -50%)' }}>
                  {v.nome}<b>{progresso(chapasDoReport(v.id), chapas[v.id] ?? {}).pct}%</b>
                </div>
              ))}
            </div>
          </div>
          <ul className="pdf-numeros">
            {VAGOES.map(v => {
              const p = progresso(chapasDoReport(v.id), chapas[v.id] ?? {})
              const fim = FASES.filter(f => f.vagaoId === v.id).map(f => f.fim).sort().at(-1)!
              return (
                <li key={v.id} data-vagao={v.id}>
                  <span className="nome">{v.nome}</span>
                  <b>{p.pct}%</b>
                  <span className="barra"><i style={{ width: `${p.pct}%` }} /></span>
                  <span className="mu">{p.concluidas} de {p.total} chapas · previsto até {diaMes(fim)}</span>
                </li>
              )
            })}
          </ul>
        </div>
      )}
      <div className="pdf-pagina pdf-timeline">
        <img className="logo" src={logo} alt="ArcelorMittal" />
        <div className="timeline"><Contingencia /></div>
      </div>
      {VAGOES.map(v => <div key={v.id} className="pdf-pagina"><Report vagaoId={v.id} /></div>)}
    </div>
  )
}
