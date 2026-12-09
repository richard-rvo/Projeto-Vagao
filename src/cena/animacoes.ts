import gsap from 'gsap'

export interface ComZ { z: number }
export interface ComXY { x: number; y: number }

/**
 * Separa (ou junta) as chapas de uma seção ao longo da normal local.
 * Mata antes qualquer tween pendente nesses alvos: passos de stagger ainda não
 * iniciados não são cancelados por overwrite:'auto'.
 */
export function explodir(alvos: ComZ[], z: number, dur: number, stagger: number) {
  gsap.killTweensOf(alvos)
  gsap.to(alvos, { z, duration: dur, ease: 'power2.out', stagger })
}

/** Chapa recém-concluída sobe um pouco e "assenta" de volta no repouso conhecido. */
export function assentar(pos: ComZ, escala: ComXY, zRepouso: number, dur: number) {
  gsap.killTweensOf([pos, escala])
  gsap.fromTo(escala, { x: 1.08, y: 1.08 }, { x: 1, y: 1, duration: dur, ease: 'back.out(3)' })
  gsap.fromTo(pos, { z: zRepouso + 0.18 }, { z: zRepouso, duration: dur, ease: 'back.out(3)' })
}
