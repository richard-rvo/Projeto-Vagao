import * as THREE from 'three'

/** Conjunto de partículas em anel (a mais antiga é reaproveitada). Tamanho/alfa/cor por partícula. */
export class Particulas {
  readonly geo = new THREE.BufferGeometry()
  readonly pos: Float32Array
  readonly vel: Float32Array
  readonly idade: Float32Array
  readonly dur: Float32Array
  /** tamanho de referência e um valor livre por partícula (calor, tom…) */
  readonly tam0: Float32Array
  readonly base: Float32Array
  readonly tam: Float32Array
  readonly alpha: Float32Array
  readonly cor: Float32Array
  readonly n: number
  private prox = 0

  constructor(n: number) {
    this.n = n
    const f = (k = 1) => new Float32Array(n * k)
    this.pos = f(3); this.vel = f(3); this.idade = f(); this.dur = f(); this.tam0 = f(); this.base = f()
    this.tam = f(); this.alpha = f(); this.cor = f(3)
    const semente = f().map(() => Math.random())
    const attr = (a: Float32Array, k: number) => new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage)
    this.geo.setAttribute('position', attr(this.pos, 3))
    this.geo.setAttribute('aTam', attr(this.tam, 1))
    this.geo.setAttribute('aAlpha', attr(this.alpha, 1))
    this.geo.setAttribute('aCor', attr(this.cor, 3))
    this.geo.setAttribute('aSemente', new THREE.BufferAttribute(semente, 1))
    this.dur.fill(1)
    this.idade.fill(1)
  }

  emitir(x: number, y: number, z: number, vx: number, vy: number, vz: number, dur: number, tam: number, base = 1) {
    const i = this.prox
    this.prox = (i + 1) % this.n
    this.pos.set([x, y, z], i * 3)
    this.vel.set([vx, vy, vz], i * 3)
    this.idade[i] = 0
    this.dur[i] = dur
    this.tam0[i] = tam
    this.base[i] = base
  }

  /** Integra (gravidade em y, arrasto) e pede ao `visual` o tamanho/alfa/cor de cada viva (v = 0..1 da vida). */
  atualizar(dt: number, gravidade: number, arrasto: number, visual: (i: number, v: number) => void) {
    const k = Math.max(0, 1 - arrasto * dt)
    for (let i = 0; i < this.n; i++) {
      if (this.idade[i] >= this.dur[i]) { this.alpha[i] = 0; continue }
      this.idade[i] += dt
      const i3 = i * 3
      this.vel[i3 + 1] += gravidade * dt
      this.vel[i3] *= k; this.vel[i3 + 1] *= k; this.vel[i3 + 2] *= k
      this.pos[i3] += this.vel[i3] * dt
      this.pos[i3 + 1] += this.vel[i3 + 1] * dt
      this.pos[i3 + 2] += this.vel[i3 + 2] * dt
      visual(i, Math.min(1, this.idade[i] / this.dur[i]))
    }
    for (const nome of ['position', 'aTam', 'aAlpha', 'aCor']) this.geo.attributes[nome].needsUpdate = true
  }

  limpar() {
    this.idade.set(this.dur)
    this.alpha.fill(0)
    this.geo.attributes.aAlpha.needsUpdate = true
  }

  /** Quantas ainda estão vivas. */
  vivas(): number {
    let k = 0
    for (let i = 0; i < this.n; i++) if (this.idade[i] < this.dur[i]) k++
    return k
  }
}
