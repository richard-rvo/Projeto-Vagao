import { useApp } from '../app/store'
import { VAGOES } from '../dados/vagoes'

/** Escolhe o vagão sem clicar no modelo. `comAmbos` (3D): também a vista com os dois. */
export function ToggleVagao({ comAmbos = false }: { comAmbos?: boolean }) {
  const vagaoId = useApp(s => s.vagaoId)
  const geral = useApp(s => s.nav.nivel === 'geral')
  const { verVagao, trocarVagao } = useApp.getState()
  const atual = comAmbos && geral ? 'ambos' : vagaoId
  const opcoes = [...(comAmbos ? [{ id: 'ambos', nome: 'Ambos' }] : []), ...VAGOES]
  return (
    <div className="toggle" role="group" aria-label="Vagão">
      {opcoes.map(o => (
        <button key={o.id} data-vagao={o.id} aria-pressed={atual === o.id} onClick={() => (comAmbos ? verVagao : trocarVagao)(o.id)}>{o.nome}</button>
      ))}
    </div>
  )
}
