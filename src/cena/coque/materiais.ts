import * as THREE from 'three'

/**
 * Coque: pedra porosa cinza-escura que, quente, brilha de vermelho a amarelo. O calor vem
 * por pedaço (atributo aCalor) e o brilho varia na superfície com um ruído, imitando as
 * frestas mais quentes. Frio e molhado, fica cinza-grafite um pouco brilhante.
 */
export function materialCoque(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: '#3b3a39', roughness: 0.78, metalness: 0.15, flatShading: true })
  const tempo = { value: 0 }
  m.userData.tempo = tempo
  m.onBeforeCompile = sh => {
    sh.uniforms.uTempo = tempo
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute float aCalor;
attribute float aVar;
varying float vCalor;
varying float vVar;
varying vec3 vLocal;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vCalor = aCalor; vVar = aVar; vLocal = position;`)
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uTempo;
varying float vCalor;
varying float vVar;
varying vec3 vLocal;
float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ruido(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
vec3 corCalor(float c) {
  vec3 col = mix(vec3(0.0), vec3(0.45, 0.03, 0.0), smoothstep(0.02, 0.3, c));
  col = mix(col, vec3(1.0, 0.22, 0.02), smoothstep(0.25, 0.7, c));
  return mix(col, vec3(1.0, 0.5, 0.12), smoothstep(0.75, 1.0, c));
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb *= 0.65 + 0.7 * vVar;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22, 0.05, 0.02), smoothstep(0.0, 0.5, vCalor));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float n = ruido(vLocal * 11.0 + vVar * 37.0);
float pisca = 0.93 + 0.07 * sin(uTempo * 2.3 + vVar * 40.0);
float c = clamp(vCalor * (0.3 + 0.95 * n) * pisca, 0.0, 1.0);
totalEmissiveRadiance = corCalor(c) * (0.08 + 1.7 * c * c);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.45, uMolhado);`)
      .replace('uniform float roughness;', 'uniform float roughness;\nuniform float uMolhado;')
    sh.uniforms.uMolhado = m.userData.molhado
  }
  m.userData.molhado = { value: 0 }
  m.customProgramCacheKey = () => 'coque'
  return m
}

/** Pedaço irregular: icosaedro com os vértices deslocados (mesmo deslocamento em vértices iguais). */
export function geometriaPedaco(): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(0.16, 0)
  const p = g.attributes.position as THREE.BufferAttribute
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const h = Math.sin(v.x * 91.7 + v.y * 37.3 + v.z * 53.1) * 43758.5
    v.multiplyScalar(0.7 + 0.55 * (h - Math.floor(h)))
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}

/**
 * Partículas (pontos) com tamanho em metros. `nuvem` dá a borda irregular do vapor;
 * sem ela, um disco suave (faísca, chama).
 */
export function materialParticulas(nuvem: boolean, aditivo: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: aditivo ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uAltura: { value: 800 } },
    vertexShader: `
attribute float aTam;
attribute float aAlpha;
attribute float aSemente;
attribute vec3 aCor;
uniform float uAltura;
varying float vAlpha;
varying float vSemente;
varying vec3 vCor;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aTam * projectionMatrix[1][1] * uAltura * 0.5 / max(-mv.z, 0.1);
  vAlpha = aAlpha; vSemente = aSemente; vCor = aCor;
}`,
    fragmentShader: `
varying float vAlpha;
varying float vSemente;
varying vec3 vCor;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float r2(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  vec2 q = gl_PointCoord - 0.5;
  float d = length(q) * 2.0;
  float a;
  ${nuvem
    ? `float ang = vSemente * 6.2831;
  vec2 rq = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * q;
  float n = r2(rq * 4.0 + vSemente * 19.0) * 0.6 + r2(rq * 9.0 - vSemente * 7.0) * 0.4;
  a = smoothstep(1.0, 0.25, d + (n - 0.5) * 0.7);
  a *= 0.55 + 0.6 * n;`
    : `a = pow(max(1.0 - d, 0.0), 1.6);`}
  if (a * vAlpha < 0.003) discard;
  gl_FragColor = vec4(vCor, a * vAlpha);
}`,
  })
}
