import type { ReactNode } from 'react'
import { useApp, type Pagina, type Sync } from '../app/store'

const PAGINAS: [Pagina, string][] = [['report', 'Report'], ['modelo', '3D'], ['timeline', 'Timeline']]
const SITUACAO: Record<Sync, string> = {
  carregando: 'Carregando…', ok: 'Salvo na planilha', salvando: 'Salvando…',
  offline: 'Sem conexão', local: 'Só neste navegador',
}

/** Submenu à direita (embaixo, no celular): páginas, ações da página e situação da gravação. */
export function Menu({ children }: { children?: ReactNode }) {
  const pagina = useApp(s => s.pagina)
  const sync = useApp(s => s.sync)
  const irPagina = useApp.getState().irPagina
  return (
    <aside className="menu">
      <nav aria-label="Páginas">
        {PAGINAS.map(([p, nome]) => (
          <button key={p} aria-current={pagina === p ? 'page' : undefined} onClick={() => irPagina(p)}>{nome}</button>
        ))}
      </nav>
      {children && <div className="menu-acoes">{children}</div>}
      <span className={`sync sync-${sync}`} role="status">{SITUACAO[sync]}</span>
    </aside>
  )
}
