import { beforeEach, expect, test } from 'vitest'
import { useProcesso } from './processo'

beforeEach(() => useProcesso.setState({ fase: 'vazio' }))

test('ciclo completo: carregar, apagar, esvaziar', () => {
  const p = () => useProcesso.getState()
  p().carregar(); expect(p().fase).toBe('carregando')
  p().apagar(); expect(p().fase).toBe('carregando') // só apaga depois de carregado
  p().concluir(); expect(p().fase).toBe('carregado')
  p().apagar(); expect(p().fase).toBe('apagando')
  p().esvaziar(); expect(p().fase).toBe('apagando') // não esvazia no meio do apagamento
  p().concluir(); expect(p().fase).toBe('apagado')
  p().concluir(); expect(p().fase).toBe('apagado')
  p().esvaziar(); expect(p().fase).toBe('vazio')
})

test('cada carga usa uma semente nova', () => {
  const s = useProcesso.getState().semente
  useProcesso.getState().carregar()
  expect(useProcesso.getState().semente).not.toBe(s)
})
