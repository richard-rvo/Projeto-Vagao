import { diasUteis, projetar, type Marcas, type Pacote, type Plano } from '../dominio/avanco'
import { listarChapas } from '../dominio/chapas'
import type { Chapa } from '../dominio/tipos'
import { SECOES, foraDoReport } from './secoes'

/** Fase 01: contingência, um vagão em reparo por vez (datas e nomes da apresentação). */
export interface Fase { id: string; vagaoId: string; nome: string; inicio: string; fim: string; secoes: string[] }

const FUNDO = ['FUNDO-01', 'FUNDO-02', 'FUNDO-03']

export const FASES: Fase[] = [
  { id: 'P0', vagaoId: 'vagao-02', nome: 'Reparo das chapas de fundo', inicio: '2026-12-14', fim: '2027-01-07', secoes: FUNDO },
  { id: 'P1', vagaoId: 'vagao-01', nome: 'Reparo das chapas de fundo', inicio: '2027-01-08', fim: '2027-01-28', secoes: FUNDO },
  { id: 'P2', vagaoId: 'vagao-01', nome: 'Substituição da comporta 03', inicio: '2027-01-29', fim: '2027-02-01', secoes: ['COMPORTA-03'] },
  { id: 'P3', vagaoId: 'vagao-01', nome: 'Chapas da galeria', inicio: '2027-02-02', fim: '2027-02-03', secoes: ['GALERIA-01', 'GALERIA-02', 'GALERIA-03'] },
  { id: 'P4', vagaoId: 'vagao-01', nome: 'Chapas laterais', inicio: '2027-02-04', fim: '2027-02-05', secoes: ['LADO-ESQ', 'LADO-DIR'] },
]

const fasesDo = (vagaoId: string) => FASES.filter(f => f.vagaoId === vagaoId)

/** Chapas de uma fase (a fileira do fundo sob a comporta fica fora do escopo). */
export const chapasDaFase = (f: Fase): Chapa[] =>
  listarChapas(SECOES.filter(s => f.secoes.includes(s.id))).filter(c => !foraDoReport(c))

export const chapasDoReport = (vagaoId: string): Chapa[] => fasesDo(vagaoId).flatMap(chapasDaFase)

export const pacotes = (vagaoId: string): Pacote[] =>
  fasesDo(vagaoId).map(f => ({ inicio: f.inicio, fim: f.fim, ids: chapasDaFase(f).map(c => c.id) }))

/** Meta diária de chapas do vagão em reparo. */
export const META = 12

/**
 * Quem está parado em reparo, a partir de cada data (em ordem). A cada inversão das máquinas,
 * acrescente uma linha. Antes da primeira é histórico: fase de testes, sem previsto.
 */
export const TURNOS = [
  { desde: '2026-12-16', vagaoId: 'vagao-01' },
  { desde: '2026-12-17', vagaoId: 'vagao-02' },
]

const HORIZONTE = '2028-12-31'

const diasDeReparo = (vagaoId: string) => TURNOS.flatMap((t, i) => {
  if (t.vagaoId !== vagaoId) return []
  const fim = TURNOS[i + 1]?.desde
  return diasUteis(t.desde, fim ?? HORIZONTE).filter(d => d !== fim)
})

export const plano = (vagaoId: string): Plano => ({
  ids: chapasDoReport(vagaoId).map(c => c.id), inicio: TURNOS[0].desde, dias: diasDeReparo(vagaoId), meta: META,
})

/** Real e projeção de cada pacote do vagão, na ordem do cronograma. */
export const projecao = (vagaoId: string, marcas: Marcas, hoje: string) =>
  projetar(pacotes(vagaoId), plano(vagaoId), marcas, hoje)

/** Marcos de longo prazo de cada vagão (só para leitura, na Timeline). */
export interface Marco { titulo: string; mes: string; detalhe: string }

const marco = (titulo: string, mes: string, detalhe: string): Marco => ({ titulo, mes, detalhe })

export const ESCOPO: Record<string, string> = {
  'vagao-01': 'Comportas 03, galerias inferior e superior, lateral e reparo das chapas de fundo (cachorros)',
  'vagao-02': 'Lateral e reparo do fundo (cachorros)',
}

export const MARCOS: Record<string, Marco[]> = {
  'vagao-01': [
    marco('Início do reparo', 'DEZ 26', 'Chapas de fundo (cachorros) – P1 da contingência'),
    marco('Chegada materiais de reparo', 'JAN 27', 'Chapas laterais, comporta 03 e chapas da galeria'),
    marco('Fim reparo', 'FEV 27', 'Comporta 03, galeria e laterais concluídas (P2–P4)'),
    marco('CAPEX: criação do PEP', 'FEV 27', 'Abertura do PEP do projeto CAPEX'),
    marco('CAPEX: criação ET e abertura de RC', 'MAR 27', 'Especificação técnica e requisição de compra'),
    marco('CAPEX: chegada material', 'NOV 27', 'Recebimento dos materiais do novo vagão'),
    marco('CAPEX: início de mobilização', 'DEZ 27', 'Mobilização da equipe e recursos'),
    marco('CAPEX: execução', 'JAN 28', 'Montagem do novo Vagão 01'),
    marco('CAPEX: término', 'FEV 28', 'Novo Vagão 01 concluído'),
  ],
  'vagao-02': [
    marco('Início do reparo', 'DEZ 26', 'Chapas de fundo (cachorros) – P0 da contingência'),
    marco('Fim do reparo paliativo', 'FEV 27', 'Vagão liberado para operação até a reforma'),
    marco('Chegada conj. comp. Sewoong', 'MAR 27', 'Entrega do conjunto completo do fornecedor'),
    marco('Início reforma chaparias', 'AGO 27', 'Substituição das chapas laterais e montagem do conjunto'),
    marco('Fim reforma', 'SET 27', 'Vagão 02 reformado e liberado'),
  ],
}

/** Semanas do quadro da contingência, na numeração da apresentação. */
export const SEMANAS = [
  ['50', '2026-12-07'], ['51', '2026-12-14'], ['52', '2026-12-21'], ['01', '2026-12-28'], ['02', '2027-01-04'],
  ['03', '2027-01-11'], ['04', '2027-01-18'], ['05', '2027-01-25'], ['06', '2027-02-01'],
].map(([numero, inicio]) => ({ numero, inicio }))

const DIA_MS = 86_400_000
const dias = (de: string, ate: string) => (Date.parse(ate) - Date.parse(de)) / DIA_MS

/** Posição de um intervalo (inclusivo) no quadro, em % das semanas; o que sobra é cortado. */
export function faixa(inicio: string, fim: string): { esquerda: number; largura: number } {
  const total = SEMANAS.length * 7
  const corte = (d: number) => Math.min(total, Math.max(0, d))
  const de = corte(dias(SEMANAS[0].inicio, inicio)), ate = corte(dias(SEMANAS[0].inicio, fim) + 1)
  return { esquerda: (de / total) * 100, largura: ((ate - de) / total) * 100 }
}
