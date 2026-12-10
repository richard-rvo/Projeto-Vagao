/** concluida = reparada (fundo) ou trocada (frente/lados); substituida = chapa de fundo trocada por nova. */
export type Status = 'pendente' | 'em-andamento' | 'concluida' | 'substituida'
export type Acao = 'troca' | 'reparo'
export type Grupo = 'frente' | 'lados' | 'fundo'
export type Vec3 = [number, number, number]

export interface SubSecao {
  id: string | null
  nome: string
  matriz: (string | null)[][]
  offset?: Vec3
}

export interface Secao {
  id: string
  nome: string
  grupo: Grupo
  acao: Acao
  /** tamanho de uma célula, em metros */
  celula: { larg: number; alt: number }
  /** posição/rotação da seção no sistema do carro */
  transform: { pos: Vec3; rot: Vec3 }
  sub: SubSecao[]
  /**
   * Parede cortada por uma linha (ex.: pontas do carro, cortadas pela rampa). Linhas iniciais
   * com menos colunas são faixas de largura total; nas demais, cada coluna empilha suas chapas
   * (altura por modelo) e a última de cada coluna vai até a linha de corte.
   * `corte` = y local da linha em x = 0 e em x = largura da seção.
   */
  parede?: { alturas: Record<string, number>; corte: [number, number] }
}

export interface Chapa {
  id: string
  secaoId: string
  subId: string | null
  linha: number
  coluna: number
  modelo: string
}

export interface RegistroChapa {
  status: Status
  data: string | null
  obs: string
}

/** Desvio anotado num bloco de trabalho (uma seção): o que fugiu do planejado. */
export interface Desvio {
  id: string
  data: string
  texto: string
}

/**
 * versao 2: fundo com a borda de 20 chapas (812 nas pontas) e calotas de 2 colunas no Fundo 02.
 * Dados versao 1 têm os IDs do fundo migrados ao carregar (dados/secoes.ts, migrarId).
 */
export interface EstadoSalvo {
  versao: 2
  carro: string
  chapas: Record<string, RegistroChapa>
  /** desvios por seção (bloco de trabalho), mais antigos primeiro */
  desvios: Record<string, Desvio[]>
  /**
   * Seções ligadas neste vagão (as que entram no acompanhamento). Ausente = o padrão do vagão
   * (dados/vagoes.ts). Desligar uma seção não apaga as marcações dela.
   */
  secoes?: string[]
  ultimoBackup: string | null
}
