import type { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { useApp } from '../app/store'
import { ESTRUTURA, type PecaEstrutura } from '../dados/estrutura'
import { SECOES } from '../dados/secoes'
import { Efeitos, ProjetarEtiquetas } from './Efeitos'
import { texturaGasta } from './texturas'
import { SecaoMalha } from './SecaoMalha'
import { emTransicao, useCamera } from './useCamera'

const semRaycast = () => null

const LADRILHO = 2.4 // metros de aço por repetição da textura de desgaste
const caixas = new Map<string, THREE.BufferGeometry>()
/** Caixa com UV em metros (a textura não estica nas peças compridas). */
function caixaMetrica([x, y, z]: [number, number, number]): THREE.BufferGeometry {
  const k = `${x}|${y}|${z}`
  let g = caixas.get(k)
  if (!g) {
    g = new THREE.BoxGeometry(x, y, z)
    const uv = g.getAttribute('uv') as THREE.BufferAttribute
    // ordem das faces: +x, −x, +y, −y, +z, −z (4 vértices cada) → (u, v) = (dimensão, dimensão)
    const dims: [number, number][] = [[z, y], [z, y], [x, z], [x, z], [x, y], [x, y]]
    for (let i = 0; i < uv.count; i++) {
      const [du, dv] = dims[Math.floor(i / 4)]
      uv.setXY(i, (uv.getX(i) * du) / LADRILHO + x * 0.37, (uv.getY(i) * dv) / LADRILHO + z * 0.23)
    }
    caixas.set(k, g)
  }
  return g
}

const prismas = new Map<string, THREE.BufferGeometry>()
/** Perfil [z, y] extrudado ao longo de x (espessura centrada em pos.x). */
function geometriaPrisma(p: PecaEstrutura): THREE.BufferGeometry {
  let g = prismas.get(p.id)
  if (!g) {
    const forma = new THREE.Shape(p.perfil!.map(([z, y]) => new THREE.Vector2(z, y)))
    g = new THREE.ExtrudeGeometry(forma, { depth: p.tamanho[0], bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 })
    const uv = g.getAttribute('uv') as THREE.BufferAttribute // ExtrudeGeometry: UV já em metros
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / LADRILHO, uv.getY(i) / LADRILHO)
    g.translate(0, 0, -p.tamanho[0] / 2)
    g.rotateY(-Math.PI / 2) // (z_shape, y, extrusão) → (z do carro, y, x do carro)
    prismas.set(p.id, g)
  }
  return g
}

export function Estrutura() {
  const nivel = useApp(s => s.nav.nivel)
  const raycast = nivel === 'geral' ? THREE.Mesh.prototype.raycast : semRaycast
  return (
    <group name="estrutura">
      {ESTRUTURA.map(p => (
        <mesh key={p.id} position={p.pos} rotation={p.rot} castShadow receiveShadow raycast={raycast} userData={{ estrutura: true, junto: p.junto }}>
          {p.tipo === 'caixa' ? <primitive object={caixaMetrica(p.tamanho)} attach="geometry" />
            : p.tipo === 'prisma' ? <primitive object={geometriaPrisma(p)} attach="geometry" />
            : <cylinderGeometry args={[p.tamanho[0], p.tamanho[2], p.tamanho[1], 28]} />}
          <meshStandardMaterial color={p.cor} map={texturaGasta()} roughness={0.75} metalness={0.3} transparent />
        </mesh>
      ))}
    </group>
  )
}

const ARRASTE = 6 // px: acima disso o gesto foi giro da câmera, não clique

export function Carro() {
  const nav = useApp(s => s.nav)
  useCamera(nav)

  const mover = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    const { setHover } = useApp.getState()
    setHover((e.object.userData.chapaId as string | undefined) ?? null)
    document.body.style.cursor = 'pointer'
  }
  const sair = () => {
    useApp.getState().setHover(null)
    document.body.style.cursor = ''
  }
  const clicar = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta > ARRASTE || emTransicao()) return
    const st = useApp.getState()
    const id = e.object.userData.chapaId as string | undefined
    if (st.nav.nivel === 'geral') st.enviar({ tipo: 'clicarCarro' })
    else if (st.nav.nivel === 'carro') { if (id) st.enviar({ tipo: 'clicarSecao', secaoId: e.object.userData.secaoId }) }
    else if (id) st.selecionar(id)
  }

  return (
    <group name="carro" onPointerMove={mover} onPointerOut={sair} onClick={clicar}>
      <Efeitos />
      <ProjetarEtiquetas />
      <Estrutura />
      {SECOES.map(s => <SecaoMalha key={s.id} secao={s} />)}
    </group>
  )
}
