import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { SECAO_DE, useApp } from '../app/store'
import { registro } from '../dominio/estado'
import type { Secao } from '../dominio/tipos'
import { criarMateriais, todos } from './materiais'
import { janelaUV } from './texturas'
import { layoutSecao, limites, type CelulaLayout } from '../dados/layout'

export const JUNTA = 0.035
export const ESPESSURA = 0.05

export type { CelulaLayout }
export { layoutSecao }

/** Centro da seção no sistema local. */
export function centroLocal(s: Secao): THREE.Vector3 {
  const b = limites(s)
  return new THREE.Vector3((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 0)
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

const ESCALA_UV = 0.28 // cada chapa usa uma janela de ~28% da textura
const porChapa = new Map<string, THREE.BufferGeometry>()
/** Geometria da chapa com UV deslocado: cada chapa mostra um trecho diferente do desgaste. */
function geometriaChapa(c: CelulaLayout): THREE.BufferGeometry {
  let g = porChapa.get(c.id)
  if (!g) {
    g = geometria(c).clone()
    const [u0, v0] = janelaUV(c.id)
    const uv = g.getAttribute('uv') as THREE.BufferAttribute
    // ExtrudeGeometry usa UV em metros; a caixa, 0..1 — normalizar pela maior dimensão
    const k = c.contorno ? ESCALA_UV / Math.max(c.larg, c.alt) : ESCALA_UV
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * k, v0 + uv.getY(i) * k)
    uv.needsUpdate = true
    porChapa.set(c.id, g)
  }
  return g
}

const geos = new Map<string, THREE.BufferGeometry>()
function geometria(c: CelulaLayout): THREE.BufferGeometry {
  const k = c.contorno ? c.contorno.map(p => p.map(n => n.toFixed(4)).join(',')).join(';') : `${c.larg.toFixed(4)}x${c.alt.toFixed(4)}`
  let g = geos.get(k)
  if (!g) {
    g = c.contorno ? chapaRecortada(c.contorno) : new THREE.BoxGeometry(c.larg - JUNTA, c.alt - JUNTA, ESPESSURA)
    geos.set(k, g)
  }
  return g
}

/** Chapa com contorno qualquer (convexo), recuada meia junta e com a espessura das outras. */
function chapaRecortada(contorno: [number, number][]): THREE.BufferGeometry {
  const cx = contorno.reduce((s, p) => s + p[0], 0) / contorno.length
  const cy = contorno.reduce((s, p) => s + p[1], 0) / contorno.length
  const recuo = JUNTA / 2
  const pts = contorno.map(([x, y], i) => {
    // desloca cada vértice para dentro pela bissetriz das arestas vizinhas
    const [px, py] = contorno[(i + contorno.length - 1) % contorno.length]
    const [nx, ny] = contorno[(i + 1) % contorno.length]
    const n1 = normalInterna(px, py, x, y, cx, cy)
    const n2 = normalInterna(x, y, nx, ny, cx, cy)
    const bx = n1[0] + n2[0], by = n1[1] + n2[1]
    const cos = (bx * n1[0] + by * n1[1]) / Math.hypot(bx, by)
    const k = recuo / Math.max(cos, 0.3) / Math.hypot(bx, by)
    return new THREE.Vector2(x + bx * k, y + by * k)
  })
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: ESPESSURA, bevelEnabled: false })
  g.translate(0, 0, -ESPESSURA / 2)
  return g
}
function normalInterna(ax: number, ay: number, bx: number, by: number, cx: number, cy: number): [number, number] {
  const dx = bx - ax, dy = by - ay, n = Math.hypot(dx, dy)
  let nx = -dy / n, ny = dx / n
  if ((cx - ax) * nx + (cy - ay) * ny < 0) { nx = -nx; ny = -ny }
  return [nx, ny]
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
          <mesh key={c.id} name={c.id} position={c.pos} geometry={geometriaChapa(c)}
            material={destaque ? mats[st].destaque : mats[st].normal}
            castShadow receiveShadow raycast={raycast} userData={{ chapaId: c.id, secaoId: secao.id }} />
        )
      })}
      {secao.acao === 'reparo' && <Fixacoes celulas={reparadas} />}
    </group>
  )
}
