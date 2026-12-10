import { useFrame, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { useApp } from '../app/store'
import * as THREE from 'three'
import { SECOES } from '../dados/secoes'
import { feita } from '../dominio/estado'
import { assentar } from './animacoes'
import { Z_ABERTA, quadroSecao, reduzMovimento, secaoAbertaAgora } from './useCamera'

/** Ao concluir uma chapa, ela "assenta": sobe um pouco e volta com um pequeno quique. */
export function Efeitos() {
  const scene = useThree(s => s.scene)
  useEffect(() => useApp.subscribe((s, antes) => {
    if (s.estado === antes.estado || reduzMovimento()) return
    for (const [id, r] of Object.entries(s.estado.chapas)) {
      if (s.vagaoId !== antes.vagaoId) return // outro vagão carregado: nada foi concluído agora
      const era = antes.estado.chapas[id]?.status
      if (!feita(r.status) || (era && feita(era))) continue
      const m = scene.getObjectByName(id)
      if (!m) continue
      const secaoId = m.userData.secaoId as string
      assentar(m.position, m.scale, secaoAbertaAgora() === secaoId ? Z_ABERTA : 0, 0.5)
    }
  }), [scene])
  return null
}

const pontos = SECOES.map(s => {
  const { centro, normal } = quadroSecao(s)
  return { id: s.id, p: centro.addScaledVector(normal, 0.45) }
})
const v = new THREE.Vector3()

/** Escreve, a cada quadro, a posição na tela das etiquetas DOM (ui/Etiquetas.tsx). */
export function ProjetarEtiquetas() {
  const camera = useThree(s => s.camera)
  const size = useThree(s => s.size)
  useFrame(() => {
    for (const { id, p } of pontos) {
      const el = document.getElementById(`tag-${id}`)
      if (!el) continue
      v.copy(p).project(camera)
      const atras = v.z > 1
      el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px) translate(-50%, -50%)`
      el.style.visibility = atras ? 'hidden' : ''
    }
  })
  return null
}
