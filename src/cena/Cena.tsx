import { OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { useApp } from '../app/store'
import { Carro } from './Carro'
import { Coque } from './coque/Coque'

export function Cena() {
  return (
    <Canvas shadows camera={{ position: [24, 14, 26], fov: 40, near: 0.1, far: 200 }}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping }}
      dpr={[1, 2]}
      onPointerMissed={e => { if (e.type === 'click' && useApp.getState().nav.nivel === 'secao') useApp.getState().selecionar(null) }}>
      <fog attach="fog" args={['#0f1113', 34, 80]} />
      <hemisphereLight args={['#dde5ee', '#3a3029', 2.8]} />
      <directionalLight position={[12, 16, 9]} intensity={5} color="#fff0dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14}
        shadow-camera-top={14} shadow-camera-bottom={-14} />
      <directionalLight position={[-10, 6, -12]} intensity={1.2} color="#8fb2d6" />
      <mesh rotation-x={-Math.PI / 2} position-y={-1.05} receiveShadow>
        <planeGeometry args={[140, 140]} />
        <meshStandardMaterial color="#0d0e10" roughness={0.95} />
      </mesh>
      {[1.6, -1.6].map(z => (
        <mesh key={z} position={[0, -1, z]}>
          <boxGeometry args={[70, 0.12, 0.12]} />
          <meshStandardMaterial color="#5b6066" metalness={0.8} roughness={0.35} />
        </mesh>
      ))}
      <Carro />
      <Coque />
      <OrbitControls makeDefault enableDamping maxPolarAngle={Math.PI * 0.49} minDistance={3} maxDistance={60} target={[0, 0.8, 0]} autoRotateSpeed={0.5} />
    </Canvas>
  )
}
