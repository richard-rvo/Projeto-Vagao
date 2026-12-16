import { useVagao } from '../../app/store'
import { ToggleVagao } from '../ToggleVagao'

export function Report() {
  const vagao = useVagao()
  return (
    <main className="report">
      <h1>Contingência – {vagao.nome}</h1>
      <ToggleVagao />
    </main>
  )
}
