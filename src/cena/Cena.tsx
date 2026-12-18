import { OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { useApp } from '../app/store'
import { VAGOES } from '../dados/vagoes'
import { Carro, CarroParado } from './Carro'
import { Coque } from './coque/Coque'
import { VISTA_GERAL } from './useCamera'

/**
 * Os vagões lado a lado: o aberto é o interativo (seções, fichas, processo do coque); os outros
 * mostram só o andamento e abrem com um clique. Trocar de vagão remonta os dois.
 */
function Vagoes() {
  const vagaoId = useApp(s => s.vagaoId)
  const z = VAGOES.find(v => v.id === vagaoId)!.z
  return (
    <>
      {VAGOES.map(v => (v.id === vagaoId ? <Carro key={v.id} /> : <CarroParado key={`parado-${v.id}`} vagao={v} />))}
      <group position-z={z}><Coque /></group>
    </>
  )
}

export function Cena() {
  return (
    <Canvas shadows camera={{ position: [24, 16, 31], fov: 40, near: 0.1, far: 200 }}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping }}
      dpr={[1, 2]}
      onPointerMissed={e => { if (e.type === 'click' && useApp.getState().nav.nivel === 'secao') useApp.getState().selecionar(null) }}>
      <fog attach="fog" args={['#f5f5f5', 40, 90]} />
      <hemisphereLight args={['#dde5ee', '#3a3029', 2.8]} />
      <directionalLight position={[12, 16, 9]} intensity={5} color="#fff0dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-16} shadow-camera-right={16}
        shadow-camera-top={16} shadow-camera-bottom={-16} />
      <directionalLight position={[-10, 6, -12]} intensity={1.2} color="#8fb2d6" />
      <mesh name="chao" rotation-x={-Math.PI / 2} position-y={-1.05} receiveShadow>
        <planeGeometry args={[140, 140]} />
        <meshStandardMaterial color="#d9d9d9" roughness={0.95} />
      </mesh>
      {/* um trilho por vagão, lado a lado */}
      {VAGOES.flatMap(v => [1.6, -1.6].map(z => (
        <mesh key={`${v.id}${z}`} position={[0, -1, v.z + z]}>
          <boxGeometry args={[70, 0.12, 0.12]} />
          <meshStandardMaterial color="#5b6066" metalness={0.8} roughness={0.35} />
        </mesh>
      )))}
      <Vagoes />
      <OrbitControls makeDefault enableDamping maxPolarAngle={Math.PI * 0.49} minDistance={3} maxDistance={60} target={VISTA_GERAL.alvo.toArray()} autoRotateSpeed={0.5} />
    </Canvas>
  )
}
