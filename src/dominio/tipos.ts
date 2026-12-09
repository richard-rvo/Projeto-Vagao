export type Status = 'pendente' | 'em-andamento' | 'concluida'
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

export interface EstadoSalvo {
  versao: 1
  carro: string
  chapas: Record<string, RegistroChapa>
  ultimoBackup: string | null
}
