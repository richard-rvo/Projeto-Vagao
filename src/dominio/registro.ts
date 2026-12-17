import type { Dados, Op } from './dados'
import { feita, registro } from './estado'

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

/**
 * O que gravar para trocar o registro `antes` (ou nenhum, se for novo) por `depois` (ou nenhum, se
 * for apagado). Chapa que sai volta a pendente; chapa que entra fica concluída no dia. Registro
 * novo com texto vazio não apaga a anotação que o dia já tinha.
 */
export function opsDoRegistro(dados: Dados, antes: LinhaRegistro | null, depois: LinhaRegistro | null): Op[] {
  const ops: Op[] = []
  const marcas = (vagao: string) => dados.chapas[vagao] ?? {}
  const diario = (vagao: string, dia: string) => dados.diario[vagao]?.[dia] ?? { planejado: null, desvio: '' }
  const mesmoVagao = !!antes && !!depois && antes.vagaoId === depois.vagaoId
  const mesmoDia = mesmoVagao && antes!.dia === depois!.dia
  if (antes) {
    const ficam = new Set(mesmoVagao ? depois!.chapas : [])
    for (const chapa of antes.chapas.filter(id => !ficam.has(id)))
      ops.push({ aba: 'Chapas', vagao: antes.vagaoId, chapa, status: 'pendente', data: null, obs: registro(marcas(antes.vagaoId), chapa).obs })
    if (!mesmoDia && antes.texto) ops.push({ aba: 'Diario', vagao: antes.vagaoId, dia: antes.dia, planejado: diario(antes.vagaoId, antes.dia).planejado, desvio: '' })
  }
  if (depois) {
    for (const chapa of depois.chapas) {
      const r = registro(marcas(depois.vagaoId), chapa)
      const status = feita(r.status) ? r.status : 'concluida'
      if (status !== r.status || r.data !== depois.dia) ops.push({ aba: 'Chapas', vagao: depois.vagaoId, chapa, status, data: depois.dia, obs: r.obs })
    }
    const atual = diario(depois.vagaoId, depois.dia)
    const texto = antes ? depois.texto : depois.texto || atual.desvio
    if (texto !== atual.desvio) ops.push({ aba: 'Diario', vagao: depois.vagaoId, dia: depois.dia, planejado: atual.planejado, desvio: texto })
  }
  return ops
}
