import { expect, test } from 'vitest'
import { navegar, type EventoNav, type Nav } from './navegacao'

const GERAL: Nav = { nivel: 'geral', secaoId: null }
const CARRO: Nav = { nivel: 'carro', secaoId: null }
const seq = (n: Nav, evs: EventoNav[]) => evs.reduce(navegar, n)

test('geral → carro ao clicar no carro', () => {
  expect(navegar(GERAL, { tipo: 'clicarCarro' })).toEqual(CARRO)
})
test('carro → seção ao clicar numa seção', () => {
  expect(navegar(CARRO, { tipo: 'clicarSecao', secaoId: 'FUNDO-01' })).toEqual({ nivel: 'secao', secaoId: 'FUNDO-01' })
})
test('voltar sobe um nível e para no geral', () => {
  const sec: Nav = { nivel: 'secao', secaoId: 'FUNDO-01' }
  expect(navegar(sec, { tipo: 'voltar' })).toEqual(CARRO)
  expect(navegar(CARRO, { tipo: 'voltar' })).toEqual(GERAL)
  expect(navegar(GERAL, { tipo: 'voltar' })).toEqual(GERAL)
})
test('clicar numa seção no nível geral não faz nada', () => {
  expect(navegar(GERAL, { tipo: 'clicarSecao', secaoId: 'FUNDO-01' })).toBe(GERAL)
})
test('irPara abre a seção de qualquer nível', () => {
  for (const n of [GERAL, CARRO, { nivel: 'secao', secaoId: 'FUNDO-01' } as Nav])
    expect(navegar(n, { tipo: 'irPara', secaoId: 'GALERIA-02' })).toEqual({ nivel: 'secao', secaoId: 'GALERIA-02' })
})
test('na seção, clicar em outra seção troca a seção aberta', () => {
  expect(navegar({ nivel: 'secao', secaoId: 'FUNDO-01' }, { tipo: 'clicarSecao', secaoId: 'LADO-ESQ' })).toEqual({ nivel: 'secao', secaoId: 'LADO-ESQ' })
})
test('sequência rápida de eventos termina num estado consistente', () => {
  expect(seq(GERAL, [{ tipo: 'clicarCarro' }, { tipo: 'clicarSecao', secaoId: 'FUNDO-01' }, { tipo: 'voltar' }, { tipo: 'voltar' }])).toEqual(GERAL)
})
