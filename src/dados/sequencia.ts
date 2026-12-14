import { listarChapas } from '../dominio/chapas'
import { CORTES_FUNDO, SECOES, foraDoReport } from './secoes'

/**
 * Sequência de execução das chapas de fundo (OPR): 20 colunas, da coluna 1 (ponta do Fundo 01)
 * à 20 (ponta do Fundo 03). Cada coluna = 1 chapa larga da borda + as chapas das 2 colunas do
 * piso logo abaixo dela (fileiras 2 a 5, esquerda depois direita). Fileira sob a comporta fora.
 * 18 colunas de 9 chapas + 2 colunas de calota com 7 = 176.
 */
const IDS = new Set(listarChapas(SECOES.filter(s => s.grupo === 'fundo')).filter(c => !foraDoReport(c)).map(c => c.id))
const p2 = (n: number) => String(n).padStart(2, '0')

function idPiso(linha: number, colGlobal: number): string | null {
  const i = CORTES_FUNDO.findIndex(f => colGlobal < (linha === 1 ? f.borda[1] : f.cols[1]))
  const c0 = linha === 1 ? CORTES_FUNDO[i].borda[0] : CORTES_FUNDO[i].cols[0]
  const id = `FUNDO-${p2(i + 1)}-L${linha}-C${p2(colGlobal - c0 + 1)}`
  return IDS.has(id) ? id : null
}

export const SEQUENCIA_FUNDO: string[][] = Array.from({ length: 20 }, (_, k) => {
  const ids = [idPiso(1, k)]
  for (let l = 2; l <= 5; l++) ids.push(idPiso(l, 2 * k), idPiso(l, 2 * k + 1))
  return ids.filter((x): x is string => !!x)
})

/** Coluna da sequência (1–20) de cada chapa de fundo. */
export const COLUNA_SEQ: Record<string, number> = Object.fromEntries(SEQUENCIA_FUNDO.flatMap((ids, k) => ids.map(id => [id, k + 1])))
