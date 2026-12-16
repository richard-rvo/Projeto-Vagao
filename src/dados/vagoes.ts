import { listarChapas } from '../dominio/chapas'
import type { Chapa, Secao } from '../dominio/tipos'
import { SECOES } from './secoes'

/**
 * Cada vagão é acompanhado à parte. O modelo 3D é o mesmo; as seções fora do vagão aparecem só
 * como estrutura (sem clique e sem status).
 */
export interface Vagao {
  id: string
  nome: string
  secoes: Secao[]
  chapas: Chapa[]
  /** posição na cena: os vagões ficam lado a lado, em trilhos paralelos (z do centro do trilho) */
  z: number
}

/** Distância entre os centros dos trilhos: o carro tem 4,2 m de largura, sobra ~2,8 m entre eles. */
export const ENTRE_TRILHOS = 7

const vagao = (id: string, nome: string, secoes: Secao[], z: number): Vagao =>
  ({ id, nome, secoes, chapas: listarChapas(secoes), z })

export const VAGOES: Vagao[] = [
  vagao('vagao-01', 'Vagão 01', SECOES, ENTRE_TRILHOS / 2),
  vagao('vagao-02', 'Vagão 02', SECOES.filter(s => s.grupo === 'fundo'), -ENTRE_TRILHOS / 2),
]

export const VAGAO_POR_ID: Record<string, Vagao> = Object.fromEntries(VAGOES.map(v => [v.id, v]))
