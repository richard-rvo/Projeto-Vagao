import { expect, test } from 'vitest'
import config from '../../vite.config'
import { CHAVE } from '../dominio/persistencia'
import { useApp } from './store'

test('outra aba salvou: esta aba recarrega o estado em vez de sobrescrever', () => {
  const id = 'COMPORTA-01-L1-C01'
  const novo = JSON.stringify({ versao: 1, carro: 'QC-01', ultimoBackup: null, chapas: { [id]: { status: 'concluida', data: '2026-12-08', obs: '' } } })
  localStorage.setItem(CHAVE, novo)
  window.dispatchEvent(new StorageEvent('storage', { key: CHAVE, newValue: novo }))
  expect(useApp.getState().estado.chapas[id]).toEqual({ status: 'concluida', data: '2026-12-08', obs: '' })
  expect(useApp.getState().aviso).toContain('outra aba')
})

test('porta fixa: sem trocar de origem (o que esconderia os dados salvos)', () => {
  const c = config as { server?: { port?: number; strictPort?: boolean }; preview?: { port?: number; strictPort?: boolean } }
  expect(c.server).toMatchObject({ port: 5173, strictPort: true })
  expect(c.preview).toMatchObject({ port: 4173, strictPort: true })
})

test('cada vagão tem seus dados: marcar no Vagão 02 não mexe no Vagão 01', () => {
  const id = 'FUNDO-02-L2-C05'
  const st = () => useApp.getState()
  st().trocarVagao('vagao-01')
  st().definirStatus(id, 'concluida')
  st().trocarVagao('vagao-02')
  expect(st().estado.carro).toBe('QC-02')
  expect(st().estado.chapas[id]).toBeUndefined()
  st().definirStatus(id, 'substituida')
  expect(JSON.parse(localStorage.getItem('reparo-vagao-02:v1')!).chapas[id].status).toBe('substituida')
  expect(JSON.parse(localStorage.getItem(CHAVE)!).chapas[id].status).toBe('concluida')
  expect(location.hash).toBe('#/vagao-02')
  st().trocarVagao('vagao-01')
  expect(st().estado.chapas[id].status).toBe('concluida')
})

test('página de gráficos tem endereço próprio', () => {
  useApp.getState().irPagina('graficos')
  expect(location.hash).toBe('#/vagao-01/graficos')
  useApp.getState().irPagina('modelo')
  expect(location.hash).toBe('#/vagao-01')
})

test('Vagão 02 só acompanha as chapas de fundo e recusa backup do Vagão 01', async () => {
  const { VAGAO_POR_ID } = await import('../dados/vagoes')
  expect(VAGAO_POR_ID['vagao-02'].chapas).toHaveLength(212)
  expect(VAGAO_POR_ID['vagao-01'].chapas).toHaveLength(383)
  useApp.getState().trocarVagao('vagao-01')
  const { texto } = useApp.getState().exportar()
  useApp.getState().trocarVagao('vagao-02')
  expect(useApp.getState().importar(texto)).toBe(false)
  expect(useApp.getState().aviso).toContain('QC-01')
})

test('o vagão ao lado aparece com o estado dele, e clicar nele abre o vagão', () => {
  const id = 'FUNDO-01-L3-C04'
  const st = () => useApp.getState()
  st().trocarVagao('vagao-01')
  st().definirStatus(id, 'substituida')
  expect(Object.keys(st().outros)).toEqual(['vagao-02'])
  st().abrirVagao('vagao-02')
  expect(st().vagaoId).toBe('vagao-02')
  expect(st().nav).toEqual({ nivel: 'carro', secaoId: null })
  expect(Object.keys(st().outros)).toEqual(['vagao-01'])
  expect(st().outros['vagao-01'].chapas[id].status).toBe('substituida')
  st().trocarVagao('vagao-01')
})

test('outra aba salvou o vagão ao lado: as cores dele atualizam', () => {
  useApp.getState().trocarVagao('vagao-01')
  const id = 'FUNDO-03-L1-C01'
  const novo = JSON.stringify({ versao: 2, carro: 'QC-02', ultimoBackup: null, desvios: {}, chapas: { [id]: { status: 'concluida', data: '2026-12-09', obs: '' } } })
  localStorage.setItem('reparo-vagao-02:v1', novo)
  window.dispatchEvent(new StorageEvent('storage', { key: 'reparo-vagao-02:v1', newValue: novo }))
  expect(useApp.getState().outros['vagao-02'].chapas[id].status).toBe('concluida')
  expect(useApp.getState().estado.carro).toBe('QC-01')
})
