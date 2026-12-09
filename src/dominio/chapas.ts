import type { Chapa, Secao } from './tipos'

export function idChapa(secaoId: string, subId: string | null, linha: number, coluna: number): string {
  return `${secaoId}${subId ? `-${subId}` : ''}-L${linha}-C${String(coluna).padStart(2, '0')}`
}

export function listarChapas(secoes: Secao[]): Chapa[] {
  const out: Chapa[] = []
  for (const s of secoes)
    for (const sub of s.sub)
      sub.matriz.forEach((linha, l) =>
        linha.forEach((modelo, c) => {
          if (!modelo) return
          out.push({ id: idChapa(s.id, sub.id, l + 1, c + 1), secaoId: s.id, subId: sub.id, linha: l + 1, coluna: c + 1, modelo })
        }))
  return out
}
