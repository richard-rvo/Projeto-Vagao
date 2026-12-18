import { useEffect, useRef, type FocusEvent } from 'react'
import { useApp, useTrava } from '../../app/store'
import type { LinhaDia } from '../../dominio/avanco'
import { diaMes, sinal } from '../formatos'

/** Evolução dia a dia. O previsto e o texto dos desvios são editáveis (gravam ao sair do campo). */
export function Diario({ vagaoId, dias, hoje }: { vagaoId: string; dias: LinhaDia[]; hoje: string }) {
  const definirDia = useApp(s => s.definirDia)
  const trava = useTrava()
  const rolagem = useRef<HTMLDivElement>(null)

  // abre a tabela já perto de hoje
  useEffect(() => {
    const caixa = rolagem.current
    const linha = caixa?.querySelector<HTMLElement>('tr.hoje')
    if (caixa && linha) caixa.scrollTop = linha.offsetTop - caixa.clientHeight / 3
  }, [])

  const previsto = (d: LinhaDia) => (e: FocusEvent<HTMLInputElement>) => {
    const v = e.target.value.trim()
    if (v === String(d.previsto ?? '')) return
    // vazio volta a usar a cota do cronograma
    definirDia(d.dia, { planejado: v === '' ? null : Math.min(1000, Math.max(0, Math.round(Number(v) || 0))) }, vagaoId)
  }

  return (
    <section className="diario">
      <h2>Evolução diária</h2>
      <div className="rolagem" ref={rolagem}>
        <table>
          <thead><tr><th>Dia</th><th>Previsto</th><th>Real</th><th>Desvio</th><th className="texto">Desvios</th></tr></thead>
          <tbody>
            {dias.map(d => (
              <tr key={d.dia} className={d.dia === hoje ? 'hoje' : d.dia > hoje ? (d.texto ? 'futuro' : 'futuro vazio') : ''}>
                <td>{diaMes(d.dia)}</td>
                <td><input type="number" min={0} max={1000} key={d.previsto} defaultValue={d.previsto ?? ''} placeholder="—" aria-label={`Previsto em ${diaMes(d.dia)}`} {...trava} onBlur={previsto(d)} /></td>
                <td>{d.real ?? ''}</td>
                <td className={d.desvio !== null && d.desvio < 0 ? 'negativo' : ''}>{d.desvio === null ? '' : sinal(d.desvio)}</td>
                <td className="texto">
                  <textarea rows={1} maxLength={500} key={d.texto} defaultValue={d.texto} placeholder="Anotar" aria-label={`Desvios em ${diaMes(d.dia)}`} {...trava}
                    onBlur={e => { const t = e.target.value.trim(); if (t !== d.texto) definirDia(d.dia, { desvio: t }, vagaoId) }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
