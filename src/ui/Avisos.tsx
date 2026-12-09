import { useApp } from '../app/store'

export function Avisos() {
  const aviso = useApp(s => s.aviso)
  const fechar = useApp(s => s.fecharAviso)
  if (!aviso) return null
  return (
    <div className="aviso" role="status">
      <span>{aviso}</span>
      <button className="fechar" aria-label="Fechar aviso" onClick={fechar}>×</button>
    </div>
  )
}
