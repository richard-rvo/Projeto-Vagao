import type { EstadoSalvo, RegistroChapa, Status } from './tipos'

const PADRAO: RegistroChapa = { status: 'pendente', data: null, obs: '' }

export function estadoVazio(carro = 'QC-01'): EstadoSalvo {
  return { versao: 1, carro, chapas: {}, ultimoBackup: null }
}

/** Data de hoje no fuso local, YYYY-MM-DD (nunca toISOString, que usa UTC). */
export function hojeISO(agora: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${agora.getFullYear()}-${p(agora.getMonth() + 1)}-${p(agora.getDate())}`
}

export function registro(e: EstadoSalvo, id: string): RegistroChapa {
  return e.chapas[id] ?? PADRAO
}

function comRegistro(e: EstadoSalvo, id: string, r: RegistroChapa): EstadoSalvo {
  const chapas = { ...e.chapas }
  if (r.status === 'pendente' && !r.obs) delete chapas[id]
  else chapas[id] = r
  return { ...e, chapas }
}

export function definirStatus(e: EstadoSalvo, id: string, s: Status, hoje: string): EstadoSalvo {
  const r = registro(e, id)
  const data = s === 'concluida' ? (r.status === 'concluida' && r.data ? r.data : hoje) : null
  return comRegistro(e, id, { ...r, status: s, data })
}

export function definirData(e: EstadoSalvo, id: string, data: string | null): EstadoSalvo {
  return comRegistro(e, id, { ...registro(e, id), data })
}

export function definirObs(e: EstadoSalvo, id: string, obs: string): EstadoSalvo {
  return comRegistro(e, id, { ...registro(e, id), obs })
}
