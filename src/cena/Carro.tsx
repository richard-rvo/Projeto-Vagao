import type { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { useApp } from '../app/store'
import { ESTRUTURA } from '../dados/estrutura'
import { SECOES } from '../dados/secoes'
import { Efeitos, ProjetarEtiquetas } from './Efeitos'
import { SecaoMalha } from './SecaoMalha'
import { emTransicao, useCamera } from './useCamera'

const semRaycast = () => null

export function Estrutura() {
  const nivel = useApp(s => s.nav.nivel)
  const raycast = nivel === 'geral' ? THREE.Mesh.prototype.raycast : semRaycast
  return (
    <group name="estrutura">
      {ESTRUTURA.map(p => (
        <mesh key={p.id} position={p.pos} rotation={p.rot} castShadow receiveShadow raycast={raycast} userData={{ estrutura: true }}>
          {p.tipo === 'caixa'
            ? <boxGeometry args={p.tamanho} />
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
