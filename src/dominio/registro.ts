import type { Dados } from './dados'
import { feita } from './estado'

/** Um dia de um vagão: as chapas que ficaram prontas e o que aconteceu. */
export interface LinhaRegistro { dia: string; vagaoId: string; chapas: string[]; texto: string }

/**
 * Tabela geral dos dois vagões, do dia mais novo ao mais antigo. Entra o dia com chapa pronta,
 * com texto e, até hoje, cada dia em que o vagão estava em reparo (`reparo`), mesmo vazio.
 * Chapa pronta sem data conta hoje.
 */
export function linhasRegistro(dados: Dados, reparo: Record<string, string[]>, hoje: string): LinhaRegistro[] {
  const mapa = new Map<string, LinhaRegistro>()
  const linha = (dia: string, vagaoId: string) => {
    const k = dia + '|' + vagaoId
    if (!mapa.has(k)) mapa.set(k, { dia, vagaoId, chapas: [], texto: '' })
    return mapa.get(k)!
  }
  for (const [vagaoId, marcas] of Object.entries(dados.chapas))
    for (const [id, r] of Object.entries(marcas)) if (feita(r.status)) linha(r.data ?? hoje, vagaoId).chapas.push(id)
  for (const [vagaoId, dias] of Object.entries(dados.diario))
    for (const [dia, l] of Object.entries(dias)) if (l.desvio) linha(dia, vagaoId).texto = l.desvio
  for (const [vagaoId, dias] of Object.entries(reparo)) for (const dia of dias) if (dia <= hoje) linha(dia, vagaoId)
  return [...mapa.values()]
    .map(l => ({ ...l, chapas: l.chapas.sort() }))
    .sort((a, b) => (a.dia === b.dia ? a.vagaoId.localeCompare(b.vagaoId) : a.dia < b.dia ? 1 : -1))
}
