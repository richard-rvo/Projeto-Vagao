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
