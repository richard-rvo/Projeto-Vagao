import { useFrame, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { useApp } from '../app/store'
import * as THREE from 'three'
import { CARRO } from '../dados/estrutura'
import { SECOES } from '../dados/secoes'
import { VAGAO_POR_ID, VAGOES } from '../dados/vagoes'
import { feita } from '../dominio/estado'
import { assentar } from './animacoes'
import { Z_ABERTA, quadroSecao, reduzMovimento, secaoAbertaAgora } from './useCamera'

/** Ao concluir uma chapa, ela "assenta": sobe um pouco e volta com um pequeno quique. */
export function Efeitos() {
  const scene = useThree(s => s.scene)
  useEffect(() => useApp.subscribe((s, antes) => {
    // outro vagão aberto: nada foi concluído agora
    if (s.dados === antes.dados || s.vagaoId !== antes.vagaoId || reduzMovimento()) return
    for (const [id, r] of Object.entries(s.dados.chapas[s.vagaoId] ?? {})) {
      const era = antes.dados.chapas[s.vagaoId]?.[id]?.status
      if (!feita(r.status) || (era && feita(era))) continue
      const m = scene.getObjectByName(id)
      if (!m) continue
      const secaoId = m.userData.secaoId as string
      assentar(m.position, m.scale, secaoAbertaAgora() === secaoId ? Z_ABERTA : 0, 0.5)
    }
  }), [scene])
  return null
}

// etiquetas das seções: no sistema do carro (soma-se o z do vagão aberto)
const pontos = SECOES.map(s => {
  const { centro, normal } = quadroSecao(s)
  return { id: s.id, p: centro.addScaledVector(normal, 0.45), doVagao: true }
})
// nome de cada vagão, acima do centro dele (já na cena)
const pontosVagoes = VAGOES.map(vg => ({ id: vg.id, p: new THREE.Vector3(0, CARRO.altura + 1.3, vg.z), doVagao: false }))
const v = new THREE.Vector3()

/** Escreve, a cada quadro, a posição na tela das etiquetas DOM (ui/Etiquetas.tsx). */
export function ProjetarEtiquetas() {
  const camera = useThree(s => s.camera)
  const size = useThree(s => s.size)
  useFrame(() => {
    const z = VAGAO_POR_ID[useApp.getState().vagaoId].z
    for (const { id, p, doVagao } of [...pontos, ...pontosVagoes]) {
      const el = document.getElementById(`tag-${id}`)
      if (!el) continue
      v.copy(p)
      if (doVagao) v.z += z
      v.project(camera)
      const atras = v.z > 1
      el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px) translate(-50%, -50%)`
      el.style.visibility = atras ? 'hidden' : ''
    }
  })
  return null
}
