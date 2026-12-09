import { useThree } from '@react-three/fiber'
import gsap from 'gsap'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import type { OrbitControls as OrbitImpl } from 'three-stdlib'
import { SECOES } from '../dados/secoes'
import type { Nav } from '../dominio/navegacao'
import type { Secao } from '../dominio/tipos'
import { todos, type MateriaisSecao } from './materiais'
import { explodir } from './animacoes'
import { centroLocal } from './SecaoMalha'
import { limites } from '../dados/layout'

export const reduzMovimento = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

let transicao: gsap.core.Timeline | null = null
let secaoAberta: string | null = null
/** Seção atualmente aberta (chapas dela repousam em z = Z_ABERTA). */
export const secaoAbertaAgora = () => secaoAberta
export const Z_ABERTA = 0.1
/** Cliques são ignorados enquanto a câmera se move (evita pular níveis com cliques repetidos). */
export const emTransicao = () => transicao !== null

const VISTAS = {
  geral: { pos: new THREE.Vector3(17, 10, 19), alvo: new THREE.Vector3(0, 0.8, 0) },
  carro: { pos: new THREE.Vector3(10, 8.5, 15), alvo: new THREE.Vector3(0, 1.1, 0) },
}

export function dimensoes(s: Secao) {
  const b = limites(s)
  return { larg: b.x1 - b.x0, alt: b.y1 - b.y0 }
}

/** Centro e normal (para fora) da seção no sistema do carro. */
export function quadroSecao(s: Secao) {
  const o = new THREE.Object3D()
  o.position.set(...s.transform.pos)
  o.rotation.set(...s.transform.rot)
  o.updateMatrixWorld()
  return { centro: o.localToWorld(centroLocal(s)), normal: new THREE.Vector3(0, 0, 1).applyQuaternion(o.quaternion) }
}

function vistaSecao(s: Secao, cam: THREE.PerspectiveCamera) {
  const { centro, normal } = quadroSecao(s)
  const { larg, alt } = dimensoes(s)
  const tf = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
  const d = Math.max(alt / 2 / tf, larg / 2 / (tf * cam.aspect)) * 1.18 + 0.6
  const pos = centro.clone().addScaledVector(normal, d)
  // pontas: olhar de cima, por dentro do carro, para a rampa não cobrir o corte das chapas
  if (s.grupo === 'lados') pos.y += d * 0.55
  return { pos, alvo: centro }
}

export function useCamera(nav: Nav) {
  const camera = useThree(s => s.camera) as THREE.PerspectiveCamera
  const controls = useThree(s => s.controls) as unknown as OrbitImpl | null
  const scene = useThree(s => s.scene)
  const aberta = useRef<string | null>(null)

  useEffect(() => {
    if (!controls) return
    const reduz = reduzMovimento()
    const dur = (x: number) => (reduz ? 0.2 : x)
    const secao = nav.nivel === 'secao' ? SECOES.find(s => s.id === nav.secaoId) ?? null : null
    const v = secao ? vistaSecao(secao, camera) : VISTAS[nav.nivel === 'carro' ? 'carro' : 'geral']

    transicao?.kill()
    controls.autoRotate = false
    controls.enabled = false
    const tl = gsap.timeline({
      onComplete: () => {
        transicao = null
        controls.enabled = true
        controls.autoRotate = nav.nivel === 'geral' && !reduz
      },
    })
    transicao = tl
    tl.to(camera.position, { x: v.pos.x, y: v.pos.y, z: v.pos.z, duration: dur(1.1), ease: 'power2.inOut' }, 0)
      .to(controls.target, { x: v.alvo.x, y: v.alvo.y, z: v.alvo.z, duration: dur(1.1), ease: 'power2.inOut', onUpdate: () => controls.update() }, 0)

    // esmaecer as outras seções e a estrutura
    scene.traverse(o => {
      const mats = o.userData.mats as MateriaisSecao | undefined
      if (mats) todos(mats).forEach(m => gsap.to(m, { opacity: !secao || o.name === secao.id ? 1 : 0.07, duration: dur(0.5), overwrite: true }))
      if (o.userData.estrutura) {
        const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial
        gsap.to(m, { opacity: !secao ? 1 : o.userData.junto?.includes(secao.id) ? 0.55 : 0.08, duration: dur(0.5), overwrite: true })
      }
    })

    // separar as juntas da seção aberta; fechar a anterior
    const abrirFechar = (id: string, z: number, stagger: number) => {
      const g = scene.getObjectByName(id)
      if (!g) return
      explodir(g.children.filter(c => c.userData.chapaId).map(c => c.position), z, dur(0.45), reduz ? 0 : stagger)
    }
    if (aberta.current && aberta.current !== secao?.id) abrirFechar(aberta.current, 0, 0)
    if (secao && aberta.current !== secao.id) abrirFechar(secao.id, Z_ABERTA, 0.004)
    aberta.current = secao?.id ?? null
    secaoAberta = aberta.current
  }, [nav, camera, controls, scene])
}
