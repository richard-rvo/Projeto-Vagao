import { listarChapas } from '../dominio/chapas'
import { CHAVE, type Destino } from '../dominio/persistencia'
import type { Chapa, EstadoSalvo, Grupo, Secao } from '../dominio/tipos'
import { SECOES } from './secoes'

/**
 * Cada vagão é acompanhado à parte: dados, backup e progresso próprios. O modelo 3D é o mesmo;
 * as seções desligadas no vagão aparecem só como estrutura (sem clique, fora do progresso).
 */
export interface Vagao extends Destino {
  id: string
  nome: string
  /** seções ligadas quando o vagão ainda não foi configurado */
  padrao: string[]
  /** IDs aceitos nos dados: todas as chapas do modelo, para uma seção desligada não perder as marcações */
  ids: Set<string>
  /** posição na cena: os vagões ficam lado a lado, em trilhos paralelos (z do centro do trilho) */
  z: number
}

/** O vagão com as seções ligadas agora (configuração salva no estado dele). */
export interface VagaoAberto extends Vagao {
  secoes: Secao[]
  chapas: Chapa[]
  /** resumo das seções ligadas, para o painel */
  escopo: string
}

const TODOS_IDS = new Set(listarChapas(SECOES).map(c => c.id))

const vagao = (id: string, nome: string, carro: string, chave: string, padrao: Secao[], z: number): Vagao =>
  ({ id, nome, carro, chave, padrao: padrao.map(s => s.id), ids: TODOS_IDS, z })

/** Distância entre os centros dos trilhos: o carro tem 4,2 m de largura, sobra ~2,8 m entre eles. */
export const ENTRE_TRILHOS = 7

export const VAGOES: Vagao[] = [
  // Vagão 01 mantém a chave original: os dados já salvos continuam nele.
  vagao('vagao-01', 'Vagão 01', 'QC-01', CHAVE, SECOES, ENTRE_TRILHOS / 2),
  vagao('vagao-02', 'Vagão 02', 'QC-02', 'reparo-vagao-02:v1', SECOES.filter(s => s.grupo === 'fundo'), -ENTRE_TRILHOS / 2),
]

export const VAGAO_POR_ID: Record<string, Vagao> = Object.fromEntries(VAGOES.map(v => [v.id, v]))

/** IDs das seções ligadas, na ordem do modelo (IDs desconhecidos são ignorados). */
export function idsLigados(v: Vagao, e?: Pick<EstadoSalvo, 'secoes'>): string[] {
  const salvas = e?.secoes?.filter(id => SECOES.some(s => s.id === id))
  const ligadas = new Set(salvas?.length ? salvas : v.padrao)
  return SECOES.filter(s => ligadas.has(s.id)).map(s => s.id)
}

/**
 * Liga ou desliga uma seção no vagão. Não desliga a última (o vagão ficaria vazio) e não mexe
 * nas marcações: as chapas de uma seção desligada continuam salvas e voltam ao religar.
 */
export function comSecao(v: Vagao, e: EstadoSalvo, secaoId: string, ligada: boolean): EstadoSalvo {
  if (!SECOES.some(s => s.id === secaoId)) return e
  const atuais = idsLigados(v, e)
  if (atuais.includes(secaoId) === ligada) return e
  const novas = ligada ? [...atuais, secaoId] : atuais.filter(id => id !== secaoId)
  if (!novas.length) return e
  return { ...e, secoes: SECOES.filter(s => novas.includes(s.id)).map(s => s.id) }
}

const NOME_GRUPO: [Grupo, string][] = [['frente', 'Frente'], ['lados', 'Lados'], ['fundo', 'Chapas de fundo']]

/** "Todas as seções", ou por grupo: o nome do grupo inteiro ou as seções ligadas dele. */
export function descreverEscopo(secoes: Secao[]): string {
  if (secoes.length === SECOES.length) return 'Todas as seções'
  return NOME_GRUPO.flatMap(([g, nome]) => {
    const doGrupo = SECOES.filter(s => s.grupo === g)
    const ligadas = doGrupo.filter(s => secoes.includes(s))
    return !ligadas.length ? [] : ligadas.length === doGrupo.length ? [nome] : ligadas.map(s => s.nome)
  }).join(' · ')
}

const cache = new Map<string, VagaoAberto>()
/** O vagão com as seções ligadas no estado `e` (mesmo objeto para a mesma configuração). */
export function vagaoAberto(v: Vagao, e?: Pick<EstadoSalvo, 'secoes'>): VagaoAberto {
  const ids = idsLigados(v, e)
  const k = `${v.id}|${ids.join(',')}`
  let r = cache.get(k)
  if (!r) {
    const secoes = SECOES.filter(s => ids.includes(s.id))
    r = { ...v, secoes, chapas: listarChapas(secoes), escopo: descreverEscopo(secoes) }
    cache.set(k, r)
  }
  return r
}
