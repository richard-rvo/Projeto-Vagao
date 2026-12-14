import { useState, type FormEvent } from 'react'
import { useApp } from '../app/store'
import { ativo } from '../app/nuvem'

const ROTULO_SYNC = {
  carregando: 'Carregando do banco…',
  ok: 'Salvo no banco',
  salvando: 'Salvando…',
  pendente: 'Alterações pendentes de envio',
  offline: 'Sem conexão com o banco',
} as const

/** Entrar/sair e situação da gravação. Sem login o sistema fica só para leitura. */
export function Acesso() {
  const usuario = useApp(s => s.usuario)
  const sync = useApp(s => s.sync)
  const [aberto, setAberto] = useState(false)
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  if (!ativo) return null

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    setEnviando(true)
    const r = await useApp.getState().entrar(email.trim(), senha)
    setEnviando(false)
    if (r) setErro(r)
    else { setAberto(false); setSenha(''); setErro(null) }
  }

  return (
    <div className="acesso">
      <span className={`sync sync-${sync}`} role="status"><i />{ROTULO_SYNC[sync]}</span>
      {usuario
        ? <><span className="mu quem" title={usuario}>Editando como {usuario}</span>
            <button className="btn" onClick={() => useApp.getState().sair()}>Sair</button></>
        : <button className="btn primario" onClick={() => setAberto(true)}>Entrar para editar</button>}
      {aberto && (
        <div className="modal-fundo" onClick={() => setAberto(false)}>
          <form className="modal" onSubmit={enviar} onClick={e => e.stopPropagation()} aria-label="Entrar">
            <h2>Entrar para editar</h2>
            <p className="mu">Quem não entra vê o report, mas não altera os dados.</p>
            <label className="campo">E-mail
              <input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} autoFocus />
            </label>
            <label className="campo">Senha
              <input type="password" autoComplete="current-password" required value={senha} onChange={e => setSenha(e.target.value)} />
            </label>
            {erro && <p className="erro" role="alert">{erro}</p>}
            <div className="acoes-g">
              <button className="btn primario" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
              <button type="button" className="btn" onClick={() => setAberto(false)}>Cancelar</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
