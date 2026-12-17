import { useApp } from '../app/store'
import { diaUtilAnterior } from '../dominio/avanco'
import { hojeISO } from '../dominio/estado'
import { diaMes } from './formatos'

const DIA_MS = 86_400_000

/** Dia que as chapas marcadas recebem: quem atualiza no dia seguinte escolhe o dia anterior uma vez. */
export function DiaRegistro() {
  const dia = useApp(s => s.diaRegistro)
  const definir = useApp.getState().definirDiaRegistro
  const hoje = hojeISO()
  const anterior = diaUtilAnterior(hoje)
  const ontem = Date.parse(hoje) - Date.parse(anterior) === DIA_MS
  return (
    <div className={'dia-registro' + (dia !== hoje ? ' outro' : '')} role="group" aria-label="Dia do registro">
      <span>Chapas marcadas entram em</span>
      <button aria-pressed={dia === hoje} onClick={() => definir(hoje)}>Hoje</button>
      <button aria-pressed={dia === anterior} onClick={() => definir(anterior)}>{ontem ? 'Ontem' : diaMes(anterior)}</button>
      <input type="date" aria-label="Outro dia" min="2026-01-01" max={hoje} value={dia}
        onChange={e => { if (e.target.value >= '2026-01-01' && e.target.value <= hoje) definir(e.target.value) }} />
    </div>
  )
}
