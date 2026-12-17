import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useApp } from '../app/store'

/** Painel da senha de edição: aparece ao tentar editar com tudo bloqueado, ou pelo cadeado do menu. */
export function Senha() {
  const aberto = useApp(s => s.pedirSenha)
  if (!aberto) return null
  return <Painel />
}

function Painel() {
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const campo = useRef<HTMLInputElement>(null)
  const { liberar, fecharSenha } = useApp.getState()
  useEffect(() => campo.current?.focus(), [])

  const entrar = async (e: FormEvent) => {
    e.preventDefault()
    if (enviando) return
    setEnviando(true)
    setErro(await liberar(senha))
    setEnviando(false)
    if (campo.current) { campo.current.select(); campo.current.focus() }
  }

  return (
    <div className="modal senha" onMouseDown={e => { if (e.target === e.currentTarget) fecharSenha() }} onKeyDown={e => { if (e.key === 'Escape') fecharSenha() }}>
      <form className="editor" role="dialog" aria-modal="true" aria-label="Senha de edição" onSubmit={entrar}>
        <h2>Edição bloqueada</h2>
        <p className="mu">Todos podem ver o report. Para alterar chapas, previstos ou ocorrências, digite a senha. Ela fica guardada só neste navegador até você bloquear de novo pelo cadeado.</p>
        <label>Senha
          <input ref={campo} type="password" autoComplete="current-password" value={senha} onChange={e => { setSenha(e.target.value); setErro(null) }} aria-invalid={erro !== null} />
        </label>
        {erro && <p className="alerta" role="alert">{erro}</p>}
        <div className="botoes">
          <span />
          <button type="button" className="btn" onClick={fecharSenha}>Cancelar</button>
          <button type="submit" className="btn primario" disabled={enviando || !senha.trim()}>{enviando ? 'Conferindo…' : 'Liberar edição'}</button>
        </div>
      </form>
    </div>
  )
}
