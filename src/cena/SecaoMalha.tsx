import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { SECAO_DE, useApp } from '../app/store'
import { registro } from '../dominio/estado'
import type { Secao } from '../dominio/tipos'
import { criarMateriais, todos } from './materiais'
import { idChapa } from '../dominio/chapas'

export const JUNTA = 0.035
export const ESPESSURA = 0.05

export interface CelulaLayout { id: string; modelo: string; pos: [number, number, number]; larg: number; alt: number }

/** Posição local (canto superior esquerdo = origem, linhas descendo em -y) de cada chapa da seção. */
export function layoutSecao(s: Secao): CelulaLayout[] {
  const maxCols = Math.max(...s.sub.flatMap(sb => sb.matriz.map(l => l.length)))
  const largura = s.celula.larg * maxCols
  const out: CelulaLayout[] = []
  for (const sb of s.sub) {
    const [ox, oy, oz] = sb.offset ?? [0, 0, 0]
    sb.matriz.forEach((linha, l) => {
      const larg = largura / linha.length
      linha.forEach((modelo, c) => {
        if (!modelo) return
        out.push({ id: idChapa(s.id, sb.id, l + 1, c + 1), modelo, larg, alt: s.celula.alt,
          pos: [ox + (c + 0.5) * larg, oy - (l + 0.5) * s.celula.alt, oz] })
      })
    })
  }
  return out
}

/** Centro da seção no sistema local. */
export function centroLocal(s: Secao): THREE.Vector3 {
  const maxCols = Math.max(...s.sub.flatMap(sb => sb.matriz.map(l => l.length)))
  const linhas = s.sub.reduce((n, sb) => n + sb.matriz.length, 0)
  return new THREE.Vector3((s.celula.larg * maxCols) / 2, -(s.celula.alt * linhas) / 2, 0)
}

const semRaycast = () => null

const PARAFUSO = new THREE.CylinderGeometry(0.03, 0.03, 0.025, 10).rotateX(Math.PI / 2)
const MAT_PARAFUSO = new THREE.MeshStandardMaterial({ color: '#9fe3c0', emissive: '#58d49a', emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.3 })
const MAX_PARAFUSOS = 4 * 220
const tmp = new THREE.Object3D()

/** Fixações acesas nas chapas reparadas do piso (diferencia reparo de troca). */
function Fixacoes({ celulas }: { celulas: CelulaLayout[] }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const im = ref.current
    if (!im) return
    let i = 0
    for (const c of celulas)
      for (const [dx, dy] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) {
        tmp.position.set(c.pos[0] + dx * c.larg, c.pos[1] + dy * c.alt, c.pos[2] + ESPESSURA / 2 + 0.012)
        tmp.updateMatrix()
        im.setMatrixAt(i++, tmp.matrix)
      }
    im.count = i
    im.instanceMatrix.needsUpdate = true
  }, [celulas])
  return <instancedMesh ref={ref} args={[PARAFUSO, MAT_PARAFUSO, MAX_PARAFUSOS]} raycast={semRaycast} />
}

const geos = new Map<string, THREE.BoxGeometry>()
function geometria(larg: number, alt: number): THREE.BoxGeometry {
  const k = `${larg.toFixed(4)}x${alt.toFixed(4)}`
  let g = geos.get(k)
  if (!g) { g = new THREE.BoxGeometry(larg - JUNTA, alt - JUNTA, ESPESSURA); geos.set(k, g) }
  return g
}

export function SecaoMalha({ secao }: { secao: Secao }) {
  const layout = useMemo(() => layoutSecao(secao), [secao])
  const mats = useMemo(() => criarMateriais(secao.acao), [secao.acao])
  useEffect(() => () => todos(mats).forEach(m => m.dispose()), [mats])
  const estado = useApp(s => s.estado)
  const hover = useApp(s => s.hover)
  const selecionada = useApp(s => s.selecionada)
  const nav = useApp(s => s.nav)
  const secaoInteira = nav.nivel === 'carro' && hover !== null && SECAO_DE[hover]?.id === secao.id
  const ativa = nav.nivel !== 'secao' || nav.secaoId === secao.id
  const raycast = ativa ? THREE.Mesh.prototype.raycast : semRaycast
  const reparadas = useMemo(() => secao.acao === 'reparo'
    ? layout.filter(c => registro(estado, c.id).status === 'concluida') : [], [secao.acao, layout, estado])

  return (
    <group name={secao.id} position={secao.transform.pos} rotation={secao.transform.rot} userData={{ secaoId: secao.id, mats }}>
      {layout.map(c => {
        const st = registro(estado, c.id).status
        const destaque = secaoInteira || (nav.nivel === 'secao' && (hover === c.id || selecionada === c.id))
        return (
          <mesh key={c.id} name={c.id} position={c.pos} geometry={geometria(c.larg, c.alt)}
            material={destaque ? mats[st].destaque : mats[st].normal}
            castShadow receiveShadow raycast={raycast} userData={{ chapaId: c.id, secaoId: secao.id }} />
        )
      })}
      {secao.acao === 'reparo' && <Fixacoes celulas={reparadas} />}
    </group>
  )
}
