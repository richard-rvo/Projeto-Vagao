export type Status = 'pendente' | 'em-andamento' | 'concluida'
export type Acao = 'troca' | 'reparo'
export type Grupo = 'frente' | 'lados' | 'piso'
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
