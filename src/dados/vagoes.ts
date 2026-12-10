import { listarChapas } from '../dominio/chapas'
import { CHAVE, type Destino } from '../dominio/persistencia'
import type { Chapa, Secao } from '../dominio/tipos'
import { SECOES } from './secoes'

/**
 * Cada vagão é acompanhado à parte: dados, backup e progresso próprios. O modelo 3D é o mesmo;
 * as seções fora do escopo do vagão aparecem só como estrutura (sem clique, fora do progresso).
 */
export interface Vagao extends Destino {
  id: string
  nome: string
  escopo: string
  secoes: Secao[]
  chapas: Chapa[]
  ids: Set<string>
}

function vagao(id: string, nome: string, carro: string, chave: string, escopo: string, secoes: Secao[]): Vagao {
  const chapas = listarChapas(secoes)
  return { id, nome, carro, chave, escopo, secoes, chapas, ids: new Set(chapas.map(c => c.id)) }
}

export const VAGOES: Vagao[] = [
  // Vagão 01 mantém a chave original: os dados já salvos continuam nele.
  vagao('vagao-01', 'Vagão 01', 'QC-01', CHAVE, 'Frente, lados e chapas de fundo', SECOES),
  vagao('vagao-02', 'Vagão 02', 'QC-02', 'reparo-vagao-02:v1', 'Só chapas de fundo (reparo ou substituição)',
    SECOES.filter(s => s.grupo === 'fundo')),
]

export const VAGAO_POR_ID: Record<string, Vagao> = Object.fromEntries(VAGOES.map(v => [v.id, v]))
