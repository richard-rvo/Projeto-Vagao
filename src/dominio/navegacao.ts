export type Nivel = 'geral' | 'carro' | 'secao'
export interface Nav { nivel: Nivel; secaoId: string | null }
export type EventoNav =
  | { tipo: 'clicarCarro' }
  | { tipo: 'clicarSecao'; secaoId: string }
  | { tipo: 'voltar' }
  | { tipo: 'irPara'; secaoId: string }

export function navegar(n: Nav, ev: EventoNav): Nav {
  switch (ev.tipo) {
    case 'clicarCarro':
      return n.nivel === 'geral' ? { nivel: 'carro', secaoId: null } : n
    case 'clicarSecao':
      return n.nivel === 'geral' ? n : { nivel: 'secao', secaoId: ev.secaoId }
    case 'irPara':
      return { nivel: 'secao', secaoId: ev.secaoId }
    case 'voltar':
      if (n.nivel === 'secao') return { nivel: 'carro', secaoId: null }
      if (n.nivel === 'carro') return { nivel: 'geral', secaoId: null }
      return n
  }
}
