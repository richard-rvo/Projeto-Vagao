import * as THREE from 'three'

/** Gerador determinístico (mulberry32), para a textura sair igual em toda carga. */
function aleatorio(semente: number) {
  let a = semente >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Textura de aço gasto (multiplica a cor do material): manchas escuras de ferrugem/coque,
 * áreas polidas pelo atrito e escorridos. `forca` 0..1 controla o contraste.
 */
function gerar(forca: number, semente: number): THREE.CanvasTexture {
  const N = 1024
  const cv = document.createElement('canvas')
  cv.width = cv.height = N
  const g = cv.getContext('2d')!
  const r = aleatorio(semente)
  g.fillStyle = '#d8d8d8'
  g.fillRect(0, 0, N, N)
  const mancha = (x: number, y: number, raio: number, cor: string, alfa: number) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, raio)
    gr.addColorStop(0, cor.replace('A', String(alfa)))
    gr.addColorStop(1, cor.replace('A', '0'))
    g.fillStyle = gr
    g.fillRect(x - raio, y - raio, raio * 2, raio * 2)
  }
  for (let i = 0; i < 260; i++) mancha(r() * N, r() * N, 40 + r() * 160, 'rgba(40,28,20,A)', 0.25 * forca + r() * 0.35 * forca)
  for (let i = 0; i < 140; i++) mancha(r() * N, r() * N, 15 + r() * 90, 'rgba(255,250,240,A)', 0.2 * forca + r() * 0.3 * forca)
  // riscos e escorridos ao longo da descida
  g.lineCap = 'round'
  for (let i = 0; i < 220; i++) {
    const x = r() * N, y = r() * N, c = 20 + r() * 160
    g.strokeStyle = r() < 0.6 ? `rgba(30,22,18,${0.25 * forca})` : `rgba(255,255,255,${0.3 * forca})`
    g.lineWidth = 0.8 + r() * 2.5
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 20, y + c); g.stroke()
  }
  // granulado fino
  const img = g.getImageData(0, 0, N, N)
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * 38 * forca
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n
  }
  g.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  return t
}

let gasto: THREE.CanvasTexture | null = null
let novo: THREE.CanvasTexture | null = null
/** Aço velho, enferrujado (chapas pendentes e estrutura). */
export const texturaGasta = () => (gasto ??= gerar(0.6, 7))
/** Aço novo: quase liso, só um leve granulado. */
export const texturaNova = () => (novo ??= gerar(0.3, 11))

/** Janela da textura usada por uma chapa (variação por chapa sem multiplicar materiais). */
export function janelaUV(id: string): [number, number] {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619)
  const r = aleatorio(h)
  return [r(), r()]
}
