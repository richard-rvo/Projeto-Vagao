import { create } from 'zustand'

/** Demonstração do ciclo do carro: carga de coque incandescente e apagamento com água. */
export type Fase = 'vazio' | 'carregando' | 'carregado' | 'apagando' | 'apagado'

export interface Processo {
  fase: Fase
  /** muda a cada carga, para variar o arranjo dos pedaços */
  semente: number
  carregar(): void
  apagar(): void
  esvaziar(): void
  /** chamado pela cena quando a animação da fase atual termina */
  concluir(): void
}

const PROXIMA: Partial<Record<Fase, Fase>> = { carregando: 'carregado', apagando: 'apagado' }

export const useProcesso = create<Processo>((set, get) => ({
  fase: 'vazio',
  semente: 1,
  carregar: () => { if (get().fase === 'vazio') set({ fase: 'carregando', semente: get().semente + 1 }) },
  apagar: () => { if (get().fase === 'carregado') set({ fase: 'apagando' }) },
  esvaziar: () => { if (get().fase === 'carregado' || get().fase === 'apagado') set({ fase: 'vazio' }) },
  concluir: () => { const p = PROXIMA[get().fase]; if (p) set({ fase: p }) },
}))
