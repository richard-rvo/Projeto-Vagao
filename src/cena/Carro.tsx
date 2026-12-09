import { SECOES } from '../dados/secoes'
import { ESTRUTURA } from '../dados/estrutura'
import { SecaoMalha } from './SecaoMalha'

export function Estrutura() {
  return (
    <group name="estrutura">
      {ESTRUTURA.map(p => (
        <mesh key={p.id} position={p.pos} rotation={p.rot} castShadow receiveShadow userData={{ estrutura: true }}>
          {p.tipo === 'caixa'
            ? <boxGeometry args={p.tamanho} />
            : <cylinderGeometry args={[p.tamanho[0], p.tamanho[2], p.tamanho[1], 28]} />}
          <meshStandardMaterial color={p.cor} roughness={0.7} metalness={0.35} transparent />
        </mesh>
      ))}
    </group>
  )
}

export function Carro() {
  return (
    <group name="carro">
      <Estrutura />
      {SECOES.map(s => <SecaoMalha key={s.id} secao={s} />)}
    </group>
  )
}
