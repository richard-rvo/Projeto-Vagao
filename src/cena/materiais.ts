import * as THREE from 'three'
import type { Acao, Status } from '../dominio/tipos'

export interface ParMaterial { normal: THREE.MeshStandardMaterial; destaque: THREE.MeshStandardMaterial }
export type MateriaisSecao = Record<Status, ParMaterial>

interface Base { cor: string; emissivo: string; intensidade: number; metal: number; rugos: number }

// Chapas em metal liso (sem textura — pedido do usuário: o realismo fica na estrutura).
// Pendente: aço com tom quente ESTÁTICO (sem pulso — decisão do usuário), bem mais quente que o
// aço escuro das substituídas para as duas não se confundirem.
// Terminadas em cinza de chapa metálica (pedido do usuário, no lugar do verde): trocada e reparada
// em aço claro, substituída (fundo) em aço escuro.
const BASE: Record<Status, Base> = {
  pendente: { cor: '#8a5a3e', emissivo: '#ff4a12', intensidade: 0.07, metal: 0.5, rugos: 0.5 },
  'em-andamento': { cor: '#d9962f', emissivo: '#f5a623', intensidade: 0.3, metal: 0.3, rugos: 0.5 },
  concluida: { cor: '#c5ced6', emissivo: '#4d86b3', intensidade: 0, metal: 0.6, rugos: 0.32 },
  substituida: { cor: '#5a626a', emissivo: '#000000', intensidade: 0, metal: 0.75, rugos: 0.3 },
}
const REPARADA: Base = { cor: '#a9b1b9', emissivo: '#000000', intensidade: 0, metal: 0.7, rugos: 0.28 }
/** Chapas fora do escopo do vagão aberto: só dão forma, no tom da estrutura. */
const FORA: Base = { cor: '#33383d', emissivo: '#000000', intensidade: 0, metal: 0.4, rugos: 0.7 }

function material(b: Base, destaque: boolean): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: b.cor,
    emissive: destaque && b.emissivo === '#000000' ? '#5a6b7a' : b.emissivo,
    emissiveIntensity: b.intensidade + (destaque ? 0.5 : 0),
    metalness: b.metal,
    roughness: b.rugos,
    transparent: true,
  })
}

const STATUS: Status[] = ['pendente', 'em-andamento', 'concluida', 'substituida']

/** Um conjunto por seção, para poder esmaecer uma seção sem afetar as outras. */
export function criarMateriais(acao: Acao): MateriaisSecao {
  const base = (s: Status) => (s === 'concluida' && acao === 'reparo' ? REPARADA : BASE[s])
  return Object.fromEntries(STATUS.map(s => [s, { normal: material(base(s), false), destaque: material(base(s), true) }])) as MateriaisSecao
}

/** Seção fora do vagão: o mesmo material para qualquer status. */
export function criarMateriaisFora(): MateriaisSecao {
  const par: ParMaterial = { normal: material(FORA, false), destaque: material(FORA, false) }
  return Object.fromEntries(STATUS.map(s => [s, par])) as MateriaisSecao
}

export function todos(m: MateriaisSecao): THREE.MeshStandardMaterial[] {
  return [...new Set(Object.values(m).flatMap(p => [p.normal, p.destaque]))]
}
