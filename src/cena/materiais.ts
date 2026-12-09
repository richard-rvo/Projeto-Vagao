import * as THREE from 'three'
import type { Acao, Status } from '../dominio/tipos'

export interface ParMaterial { normal: THREE.MeshStandardMaterial; destaque: THREE.MeshStandardMaterial }
export type MateriaisSecao = Record<Status, ParMaterial>

// Chapas em metal liso (sem textura — pedido do usuário: o realismo fica na estrutura).
// Pendente: aço escuro com tom quente ESTÁTICO (sem pulso — decisão do usuário).
const BASE: Record<Status, { cor: string; emissivo: string; intensidade: number; metal: number; rugos: number }> = {
  pendente: { cor: '#7a6a5f', emissivo: '#ff4a12', intensidade: 0.03, metal: 0.55, rugos: 0.45 },
  'em-andamento': { cor: '#d9962f', emissivo: '#f5a623', intensidade: 0.3, metal: 0.3, rugos: 0.5 },
  concluida: { cor: '#c5ced6', emissivo: '#4d86b3', intensidade: 0, metal: 0.6, rugos: 0.32 },
}
export const COR_REPARADA = '#8fb8a4'

function material(status: Status, acao: Acao, destaque: boolean): THREE.MeshStandardMaterial {
  const b = BASE[status]
  return new THREE.MeshStandardMaterial({
    color: status === 'concluida' && acao === 'reparo' ? COR_REPARADA : b.cor,
    emissive: b.emissivo,
    emissiveIntensity: b.intensidade + (destaque ? 0.5 : 0),
    metalness: b.metal,
    roughness: b.rugos,
    transparent: true,
  })
}

/** Um conjunto por seção, para poder esmaecer uma seção sem afetar as outras. */
export function criarMateriais(acao: Acao): MateriaisSecao {
  const par = (s: Status): ParMaterial => ({ normal: material(s, acao, false), destaque: material(s, acao, true) })
  return { pendente: par('pendente'), 'em-andamento': par('em-andamento'), concluida: par('concluida') }
}

export function todos(m: MateriaisSecao): THREE.MeshStandardMaterial[] {
  return Object.values(m).flatMap(p => [p.normal, p.destaque])
}
