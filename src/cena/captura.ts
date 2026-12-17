/** Foto da cena 3D com os dois vagões, para o PDF. As etiquetas vão em fração da imagem. */
export interface Foto3D {
  img: string
  largura: number
  altura: number
  etiquetas: Record<string, { x: number; y: number }>
}

let capturador: (() => Promise<Foto3D>) | null = null

/** A cena registra como se fotografa; devolve a função que desfaz o registro. */
export function registrarCaptura(f: () => Promise<Foto3D>) {
  capturador = f
  return () => { if (capturador === f) capturador = null }
}

export const temCaptura = () => capturador !== null
export const capturar3D = () => (capturador ? capturador() : Promise.reject(new Error('A cena 3D não está aberta.')))

const espera = (ms: number) => new Promise(r => setTimeout(r, ms))

/** Espera a cena abrir e fotografa; sem cena em `limite` ms, null. */
export async function fotografar3D(limite = 12_000): Promise<Foto3D | null> {
  for (let t = 0; !temCaptura(); t += 100) {
    if (t >= limite) return null
    await espera(100)
  }
  await espera(700) // materiais e sombras assentam nos primeiros quadros
  try { return await capturar3D() } catch { return null }
}
