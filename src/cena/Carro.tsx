import type { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { useApp, useVagao } from '../app/store'
import { vagaoAberto, type Vagao } from '../dados/vagoes'
import { ESTRUTURA, type PecaEstrutura } from '../dados/estrutura'
import { SECOES } from '../dados/secoes'
import { Efeitos, ProjetarEtiquetas } from './Efeitos'
import { SecaoMalha } from './SecaoMalha'
import { emTransicao, useCamera } from './useCamera'

const semRaycast = () => null

const prismas = new Map<string, THREE.BufferGeometry>()
/** Perfil [z, y] extrudado ao longo de x (espessura centrada em pos.x). */
function geometriaPrisma(p: PecaEstrutura): THREE.BufferGeometry {
  let g = prismas.get(p.id)
  if (!g) {
    const forma = new THREE.Shape(p.perfil!.map(([z, y]) => new THREE.Vector2(z, y)))
    g = new THREE.ExtrudeGeometry(forma, { depth: p.tamanho[0], bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 })
    g.translate(0, 0, -p.tamanho[0] / 2)
    g.rotateY(-Math.PI / 2) // (z_shape, y, extrusão) → (z do carro, y, x do carro)
    prismas.set(p.id, g)
  }
  return g
}

/** `parado`: vagão ao lado — sempre clicável (o clique abre esse vagão) e fora do esmaecer da câmera. */
export function Estrutura({ parado = false }: { parado?: boolean }) {
  const nivel = useApp(s => s.nav.nivel)
  const raycast = parado || nivel === 'geral' ? THREE.Mesh.prototype.raycast : semRaycast
  return (
    <group name={parado ? undefined : 'estrutura'}>
      {ESTRUTURA.map(p => (
        <mesh key={p.id} position={p.pos} rotation={p.rot} castShadow receiveShadow raycast={raycast}
          userData={parado ? {} : { estrutura: true, junto: p.junto }}>
          {p.tipo === 'caixa' ? <boxGeometry args={p.tamanho} />
            : p.tipo === 'prisma' ? <primitive object={geometriaPrisma(p)} attach="geometry" />
            : <cylinderGeometry args={[p.tamanho[0], p.tamanho[2], p.tamanho[1], 28]} />}
          <meshStandardMaterial color={p.cor} roughness={0.7} metalness={0.35} transparent />
        </mesh>
      ))}
    </group>
  )
}

const ARRASTE = 6 // px: acima disso o gesto foi giro da câmera, não clique

export function Carro() {
  const nav = useApp(s => s.nav)
  const vagao = useVagao()
  useCamera(nav, vagao.z)

  const mover = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    const st = useApp.getState()
    st.setHover((e.object.userData.chapaId as string | undefined) ?? null)
    st.setHoverVagao(st.nav.nivel === 'geral' ? st.vagaoId : null)
    document.body.style.cursor = 'pointer'
  }
  const sair = () => {
    useApp.getState().setHover(null)
    useApp.getState().setHoverVagao(null)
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
    <group name="carro" position-z={vagao.z} onPointerMove={mover} onPointerOut={sair} onClick={clicar}>
      <Efeitos />
      <ProjetarEtiquetas />
      <Estrutura />
      {SECOES.map(s => <SecaoMalha key={s.id} secao={s} rastreada={vagao.secoes.includes(s)} />)}
    </group>
  )
}

/**
 * Vagão ao lado (não é o aberto): mostra o andamento dele, sem ficha nem seções.
 * Clique abre esse vagão. Só aparece na vista geral: aproximando do vagão aberto, ele ficaria na
 * frente da câmera (e, só escondido, ainda pegaria cliques).
 */
export function CarroParado({ vagao }: { vagao: Vagao }) {
  const estado = useApp(s => s.outros[vagao.id])
  const nivel = useApp(s => s.nav.nivel)
  if (!estado || nivel !== 'geral') return null
  const { secoes } = vagaoAberto(vagao, estado)

  const mover = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    useApp.getState().setHover(null)
    useApp.getState().setHoverVagao(vagao.id)
    document.body.style.cursor = 'pointer'
  }
  const sair = () => {
    useApp.getState().setHoverVagao(null)
    document.body.style.cursor = ''
  }
  const clicar = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta > ARRASTE || emTransicao()) return
    document.body.style.cursor = ''
    useApp.getState().abrirVagao(vagao.id)
  }

  return (
    <group name={`parado-${vagao.id}`} position-z={vagao.z} onPointerMove={mover} onPointerOut={sair} onClick={clicar}>
      <Estrutura parado />
      {SECOES.map(s => <SecaoMalha key={s.id} secao={s} rastreada={secoes.includes(s)} estado={estado} />)}
    </group>
  )
}
