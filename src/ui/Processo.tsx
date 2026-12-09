import { useApp } from '../app/store'
import { useProcesso } from '../app/processo'

/** Volta para a vista geral (onde o ciclo aparece inteiro) antes de animar. */
function irParaGeral() {
  const st = useApp.getState()
  st.selecionar(null)
  while (useApp.getState().nav.nivel !== 'geral') useApp.getState().enviar({ tipo: 'voltar' })
}

export function Processo() {
  const fase = useProcesso(s => s.fase)
  const { carregar, apagar, esvaziar } = useProcesso.getState()
  const andamento = fase === 'carregando' || fase === 'apagando'
  return (
    <div className="processo" role="group" aria-label="Simulação do ciclo do carro">
      {fase === 'vazio' && (
        <button className="btn quente" onClick={() => { irParaGeral(); carregar() }}>Carregar coque</button>
      )}
      {fase === 'carregado' && (
        <button className="btn agua" onClick={() => { irParaGeral(); apagar() }}>Apagar com água</button>
      )}
      {andamento && (
        <div className="andamento" aria-live="polite">
          <span>{fase === 'carregando' ? 'Carregando coque…' : 'Apagando…'}</span>
          <div className={`barra ${fase}`}><i id="processo-barra" /></div>
        </div>
      )}
      {(fase === 'carregado' || fase === 'apagado') && (
        <button className="btn" onClick={esvaziar}>Esvaziar</button>
      )}
    </div>
  )
}
