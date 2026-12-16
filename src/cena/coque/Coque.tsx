import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import { useApp } from '../../app/store'
import { useProcesso, type Fase } from '../../app/processo'
import { CARRO } from '../../dados/estrutura'
import { geometriaPedaco, materialCoque, materialParticulas } from './materiais'
import { Particulas } from './Particulas'
import { AGUA, GUIA, calorEm, gerarCarga, passo, posicaoEm, superficie, xGuia, type Carga } from './simulacao'

const semRaycast = () => null
const L = CARRO.comprimento
const W = CARRO.largura
const Y_CHUVEIRO = 6.4
const Y_CHUVEIRO_FORA = 12
const ZS_CHUVEIRO = [-0.95, 0.95]
const N_GOTAS = 1600
const ALTURA_GOTA = 0.5

const tmp = new THREE.Object3D()
const p = { x: 0, y: 0, z: 0 }
const CIMA = new THREE.Vector3(0, 1, 0)
const dir = new THREE.Vector3()
const j = (a: number) => (Math.random() * 2 - 1) * a
const suave = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
const dentro = (x: number, z: number) => Math.abs(x) < L / 2 && Math.abs(z) < W / 2

function criarMalha(c: Carga, geo: THREE.BufferGeometry, mat: THREE.Material) {
  const im = new THREE.InstancedMesh(geo, mat, c.n)
  im.frustumCulled = false
  im.raycast = semRaycast
  const calor = new THREE.InstancedBufferAttribute(new Float32Array(c.calor0), 1).setUsage(THREE.DynamicDrawUsage)
  geo.setAttribute('aCalor', calor)
  geo.setAttribute('aVar', new THREE.InstancedBufferAttribute(c.variacao, 1))
  return im
}

/** Matriz do pedaço i no repouso, ou em voo no instante t da carga. */
function escreverMatriz(im: THREE.InstancedMesh, c: Carga, i: number, t: number, visivel: boolean) {
  const i3 = i * 3
  if (!visivel) {
    tmp.scale.setScalar(0)
  } else {
    // em voo gira; ao pousar para na rotação final
    const falta = Math.max(0, c.saida[i] + c.voo[i] - t)
    tmp.position.set(p.x, p.y, p.z)
    tmp.rotation.set(c.rot[i3] - c.giro[i3] * falta, c.rot[i3 + 1] - c.giro[i3 + 1] * falta, c.rot[i3 + 2] - c.giro[i3 + 2] * falta)
    tmp.scale.set(c.escala[i3], c.escala[i3 + 1], c.escala[i3 + 2])
  }
  tmp.updateMatrix()
  im.setMatrixAt(i, tmp.matrix)
}

/** Guia de coque: calha inclinada que corre ao longo do carro despejando pela boca. */
function Guia({ guia }: { guia: RefObject<THREE.Group | null> }) {
  const aco = <meshStandardMaterial color="#3a3f44" roughness={0.7} metalness={0.4} />
  return (
    <group ref={guia} position={[GUIA.x0, GUIA.y, GUIA.z]} visible={false}>
      <group rotation-x={0.42}>
        <mesh position={[0, -0.06, -1.7]}><boxGeometry args={[1.6, 0.08, 3.4]} />{aco}</mesh>
        {[-1, 1].map(s => <mesh key={s} position={[s * 0.82, 0.28, -1.7]}><boxGeometry args={[0.08, 0.72, 3.4]} />{aco}</mesh>)}
        <mesh position={[0, 0.1, -1.8]}>
          <boxGeometry args={[1.5, 0.24, 3.2]} />
          <meshStandardMaterial color="#3a1a0c" emissive="#ff6a14" emissiveIntensity={2.2} roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.66, -1.7]}><boxGeometry args={[1.7, 0.06, 3.4]} />{aco}</mesh>
      </group>
      <mesh position={[0, 1.9, -2.6]}><boxGeometry args={[0.3, 2.6, 0.3]} />{aco}</mesh>
    </group>
  )
}

/** Chuveiro da torre de apagamento: dois tubos ao longo do carro com bicos. */
function Chuveiro({ chuveiro }: { chuveiro: RefObject<THREE.Group | null> }) {
  const aco = <meshStandardMaterial color="#59616a" roughness={0.45} metalness={0.7} />
  return (
    <group ref={chuveiro} position-y={Y_CHUVEIRO_FORA} visible={false}>
      {ZS_CHUVEIRO.map(z => (
        <group key={z} position-z={z}>
          <mesh rotation-z={Math.PI / 2}><cylinderGeometry args={[0.11, 0.11, L + 0.6, 16]} />{aco}</mesh>
          {Array.from({ length: 17 }, (_, k) => (
            <mesh key={k} position={[-L / 2 + k * (L / 16), -0.16, 0]}><cylinderGeometry args={[0.04, 0.07, 0.14, 8]} />{aco}</mesh>
          ))}
        </group>
      ))}
      <mesh position={[-L / 2 - 0.3, 0, 0]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.13, 0.13, 2.3, 16]} />{aco}</mesh>
      <mesh position={[-L / 2 - 0.3, 1.6, 0]}><cylinderGeometry args={[0.13, 0.13, 3.2, 16]} />{aco}</mesh>
    </group>
  )
}

/**
 * Demonstração do ciclo do carro de apagamento: o coque incandescente cai da guia e enche a
 * caçamba; depois a água do chuveiro apaga a carga, levantando uma nuvem de vapor.
 */
export function Coque() {
  const semente = useProcesso(s => s.semente)
  const nivel = useApp(s => s.nav.nivel)
  const carga = useMemo(() => gerarCarga(semente), [semente])
  const mat = useMemo(() => materialCoque(), [])
  const { malha, geo } = useMemo(() => {
    const geo = geometriaPedaco()
    return { geo, malha: criarMalha(carga, geo, mat) }
  }, [carga, mat])
  useEffect(() => () => { geo.dispose(); malha.dispose() }, [geo, malha])

  // água: gotas alongadas, orientadas pela velocidade
  const gotas = useMemo(() => {
    const im = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.012, 0.012, ALTURA_GOTA, 5),
      new THREE.MeshBasicMaterial({ color: '#d6ecff', transparent: true, opacity: 0.42, depthWrite: false }),
      N_GOTAS)
    im.frustumCulled = false
    im.raycast = semRaycast
    return { im, pos: new Float32Array(N_GOTAS * 3), vel: new Float32Array(N_GOTAS * 3), viva: new Uint8Array(N_GOTAS), espera: new Float32Array(N_GOTAS) }
  }, [])
  const faiscas = useMemo(() => ({ p: new Particulas(500), m: materialParticulas(false, true) }), [])
  const chamas = useMemo(() => ({ p: new Particulas(260), m: materialParticulas(false, true) }), [])
  const vapor = useMemo(() => ({ p: new Particulas(1100), m: materialParticulas(true, false) }), [])
  const topo = useMemo(() => Array.from({ length: carga.n }, (_, i) => i).filter(i => carga.profundidade[i] < 0.2), [carga])

  const guia = useRef<THREE.Group>(null)
  const chuveiro = useRef<THREE.Group>(null)
  const luzes = useRef<(THREE.PointLight | null)[]>([])
  const luzGuia = useRef<THREE.PointLight>(null)
  const estado = useRef({ fase: 'vazio' as Fase, t: 0, escrito: new Uint8Array(0), sobraVapor: 0, sobraChama: 0 })

  useFrame((st, dtBruto) => {
    const e = estado.current
    const proc = useProcesso.getState()
    const dt = passo(dtBruto, proc.fase === 'carregando' || proc.fase === 'apagando')
    const c = carga
    const calor = geo.attributes.aCalor as THREE.InstancedBufferAttribute
    const k = calor.array as Float32Array

    // mudou de fase (ou de carga): recomeça o relógio e reescreve tudo
    if (proc.fase !== e.fase || e.escrito.length !== c.n) {
      e.fase = proc.fase
      e.t = 0
      e.escrito = new Uint8Array(c.n)
      if (e.fase === 'vazio') { faiscas.p.limpar(); chamas.p.limpar(); vapor.p.limpar(); gotas.viva.fill(0) }
      if (e.fase === 'carregando' || e.fase === 'carregado') k.set(c.calor0)
      if (e.fase === 'apagado') k.fill(0)
      if (e.fase === 'apagando') for (let i = 0; i < N_GOTAS; i++) { gotas.viva[i] = 0; gotas.espera[i] = AGUA.inicio + Math.random() * 1.4 }
      calor.needsUpdate = true
      mat.userData.molhado.value = e.fase === 'apagado' ? 1 : 0
    }
    const tAntes = e.t
    e.t += dt
    const t = e.t
    mat.userData.tempo.value += dt
    malha.visible = e.fase !== 'vazio'

    // --- pedaços ---
    let somaCalor = 0
    let pousados = 0
    if (e.fase === 'carregando') {
      for (let i = 0; i < c.n; i++) {
        const s = posicaoEm(c, i, t, p)
        if (s === 'voando') { escreverMatriz(malha, c, i, t, true); e.escrito[i] = 2; continue }
        if (s === 'oculto') { if (e.escrito[i] !== 1) { escreverMatriz(malha, c, i, t, false); e.escrito[i] = 1 } continue }
        pousados++
        somaCalor += k[i]
        if (e.escrito[i] === 3) continue
        escreverMatriz(malha, c, i, t, true)
        e.escrito[i] = 3
        // ao bater na pilha, algumas faíscas
        if (tAntes > 0 && Math.random() < 0.35)
          for (let f = 0; f < 2; f++)
            faiscas.p.emitir(p.x, p.y + 0.1, p.z, j(1.6), 1.5 + Math.random() * 3, j(1.6), 0.5 + Math.random() * 0.8, 0.07 + Math.random() * 0.05)
      }
      malha.instanceMatrix.needsUpdate = true
      if (guia.current) {
        const xg = xGuia(t)
        guia.current.position.x = xg
        guia.current.visible = xg < L / 2 + 2.5
        if (luzGuia.current) {
          luzGuia.current.position.set(xg, GUIA.y - 0.8, GUIA.z + 0.6)
          luzGuia.current.intensity = guia.current.visible ? 18 : 0
        }
        // faíscas na boca da guia
        if (guia.current.visible && xg > -L / 2 - 0.5 && xg < L / 2 + 0.5)
          for (let f = 0; f < 3; f++) faiscas.p.emitir(xg + j(0.6), GUIA.y - 0.1, GUIA.z + 0.2, j(1.2), 0.5 + Math.random() * 2, 1 + Math.random() * 2.5, 0.4 + Math.random() * 0.7, 0.06 + Math.random() * 0.05)
      }
      if (t >= c.duracaoCarga) proc.concluir()
    } else {
      if (guia.current) guia.current.visible = false
      if (luzGuia.current) luzGuia.current.intensity = 0
      if (e.fase !== 'vazio' && e.escrito[0] !== 3) {
        for (let i = 0; i < c.n; i++) { posicaoEm(c, i, Infinity, p); escreverMatriz(malha, c, i, Infinity, true) }
        e.escrito.fill(3)
        malha.instanceMatrix.needsUpdate = true
      }
      if (e.fase !== 'vazio') pousados = c.n
    }

    // --- apagamento: o calor cai e vira vapor ---
    let retirado = 0
    if (e.fase === 'apagando') {
      for (let i = 0; i < c.n; i++) {
        const novo = calorEm(c, i, t)
        retirado += k[i] - novo
        k[i] = novo
        somaCalor += novo
      }
      calor.needsUpdate = true
      mat.userData.molhado.value = suave(1, c.duracaoApagamento - 1.5, t)
      if (t >= c.duracaoApagamento) proc.concluir()
    } else if (e.fase === 'carregado') {
      somaCalor = 0
      for (let i = 0; i < c.n; i++) somaCalor += k[i]
    }
    const brilho = pousados ? somaCalor / c.n : 0

    // vapor proporcional ao calor retirado; sai da superfície, sobre os pedaços que estão apagando
    e.sobraVapor += retirado * 0.3
    while (e.sobraVapor >= 1) {
      e.sobraVapor--
      let i = topo[(Math.random() * topo.length) | 0]
      for (let tent = 0; tent < 6 && !(k[i] > 0.02 && k[i] < c.calor0[i] * 0.97); tent++) i = topo[(Math.random() * topo.length) | 0]
      const x = c.alvo[i * 3] + j(0.3), z = c.alvo[i * 3 + 2] + j(0.3)
      vapor.p.emitir(x, superficie(x, z) + 0.15, z, 0.35 + j(0.3), 2.4 + Math.random() * 2.4, j(0.3), 4 + Math.random() * 2.5, 3 + Math.random() * 3.5, k[i])
    }
    vapor.p.atualizar(dt, 0, 0.3, (i, v) => {
      const p0 = vapor.p
      p0.tam[i] = 0.5 + (p0.tam0[i] - 0.5) * (1 - (1 - v) ** 2)
      p0.alpha[i] = 0.4 * suave(0, 0.08, v) * (1 - v) ** 1.6
      const brasa = 0.6 * p0.base[i] * (1 - v) ** 3
      p0.cor[i * 3] = 0.9 + 0.1 * brasa
      p0.cor[i * 3 + 1] = 0.92 - 0.42 * brasa
      p0.cor[i * 3 + 2] = 0.95 - 0.7 * brasa
    })

    // chamas baixas sobre o coque quente
    const quente = e.fase === 'carregando' || e.fase === 'carregado' || e.fase === 'apagando'
    if (quente && topo.length) {
      e.sobraChama += dt * 110 * Math.min(1, brilho * 1.6)
      while (e.sobraChama >= 1) {
        e.sobraChama--
        const i = topo[(Math.random() * topo.length) | 0]
        if (k[i] < 0.35 || (e.fase === 'carregando' && t < c.saida[i] + c.voo[i])) continue
        chamas.p.emitir(c.alvo[i * 3] + j(0.1), c.alvo[i * 3 + 1] + 0.12, c.alvo[i * 3 + 2] + j(0.1), j(0.1), 0.5 + Math.random() * 0.7, j(0.1),
          0.35 + Math.random() * 0.5, 0.3 + Math.random() * 0.3, k[i])
      }
    } else e.sobraChama = 0
    chamas.p.atualizar(dt, 0.6, 0.5, (i, v) => {
      const p0 = chamas.p
      p0.tam[i] = p0.tam0[i] * (1 - 0.65 * v)
      p0.alpha[i] = 0.5 * p0.base[i] * suave(0, 0.12, v) * (1 - v)
      p0.cor[i * 3] = 1
      p0.cor[i * 3 + 1] = 0.75 - 0.5 * v
      p0.cor[i * 3 + 2] = 0.3 - 0.27 * v
    })
    faiscas.p.atualizar(dt, -7, 0.6, (i, v) => {
      const p0 = faiscas.p
      p0.tam[i] = p0.tam0[i] * (1 - 0.5 * v)
      p0.alpha[i] = 1 - v * v
      p0.cor[i * 3] = 1
      p0.cor[i * 3 + 1] = 0.85 - 0.55 * v
      p0.cor[i * 3 + 2] = 0.45 - 0.42 * v
    })
    const altura = st.gl.domElement.height
    for (const m of [faiscas.m, chamas.m, vapor.m]) m.uniforms.uAltura.value = altura

    // --- água ---
    const molhando = e.fase === 'apagando' && t < AGUA.fim(c)
    let ativas = 0
    for (let i = 0; i < N_GOTAS; i++) {
      const i3 = i * 3
      if (!gotas.viva[i]) {
        if (!molhando || t < gotas.espera[i]) { tmp.scale.setScalar(0); tmp.updateMatrix(); gotas.im.setMatrixAt(i, tmp.matrix); continue }
        const zb = ZS_CHUVEIRO[i % 2]
        gotas.pos.set([-L / 2 + 0.1 + Math.random() * (L - 0.2), Y_CHUVEIRO - 0.25, zb + j(0.05)], i3)
        gotas.vel.set([j(0.5), -2.5 - Math.random() * 2, j(1.3) + zb * 0.25], i3)
        gotas.viva[i] = 1
      }
      gotas.vel[i3 + 1] -= 9.8 * dt
      gotas.pos[i3] += gotas.vel[i3] * dt
      gotas.pos[i3 + 1] += gotas.vel[i3 + 1] * dt
      gotas.pos[i3 + 2] += gotas.vel[i3 + 2] * dt
      const x = gotas.pos[i3], y = gotas.pos[i3 + 1], z = gotas.pos[i3 + 2]
      const chao = dentro(x, z) ? superficie(x, z) : -1
      if (y < chao + 0.05) {
        gotas.viva[i] = 0
        gotas.espera[i] = 0
        // respingo vira névoa sobre o coque ainda quente
        if (chao > 0 && Math.random() < 0.012) vapor.p.emitir(x, chao + 0.1, z, j(0.4), 1 + Math.random(), j(0.4), 1.5 + Math.random(), 0.9 + Math.random(), 0.4)
        i--; continue // reaproveita já neste quadro (ou esconde, se a água parou)
      }
      ativas++
      dir.set(gotas.vel[i3], gotas.vel[i3 + 1], gotas.vel[i3 + 2]).normalize()
      tmp.position.set(x, y, z)
      tmp.quaternion.setFromUnitVectors(CIMA, dir)
      tmp.scale.setScalar(1)
      tmp.updateMatrix()
      gotas.im.setMatrixAt(i, tmp.matrix)
      tmp.quaternion.identity()
    }
    gotas.im.visible = ativas > 0
    gotas.im.instanceMatrix.needsUpdate = true

    // chuveiro desce para o apagamento e sobe depois
    if (chuveiro.current) {
      const alvo = e.fase === 'apagando' ? Y_CHUVEIRO : Y_CHUVEIRO_FORA
      const g = chuveiro.current
      g.position.y += (alvo - g.position.y) * Math.min(1, dt * 2.5)
      g.visible = g.position.y < Y_CHUVEIRO_FORA - 0.05
    }

    // a carga incandescente ilumina a caçamba e o entorno
    luzes.current.forEach(l => { if (l) l.intensity = 55 * brilho })

    const barra = document.getElementById('processo-barra')
    if (barra) {
      const total = e.fase === 'carregando' ? c.duracaoCarga : e.fase === 'apagando' ? c.duracaoApagamento : 0
      barra.style.transform = `scaleX(${total ? Math.min(1, t / total) : 1})`
    }
  })

  return (
    <group name="processo" visible={nivel !== 'secao'}>
      <primitive object={malha} />
      <primitive object={gotas.im} />
      <points geometry={faiscas.p.geo} material={faiscas.m} frustumCulled={false} raycast={semRaycast} />
      <points geometry={chamas.p.geo} material={chamas.m} frustumCulled={false} raycast={semRaycast} />
      <points geometry={vapor.p.geo} material={vapor.m} frustumCulled={false} raycast={semRaycast} renderOrder={2} />
      <Guia guia={guia} />
      <Chuveiro chuveiro={chuveiro} />
      <pointLight ref={luzGuia} color="#ff7a2a" intensity={0} distance={7} decay={2} />
      {[-5, 0, 5].map((x, i) => (
        <pointLight key={x} ref={l => { luzes.current[i] = l }} position={[x, 3.4, 0.3]} color="#ff6a26" intensity={0} distance={14} decay={2} />
      ))}
    </group>
  )
}
