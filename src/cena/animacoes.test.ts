import { expect, test } from 'vitest'
import { assentar, explodir } from './animacoes'

const esperar = (ms: number) => new Promise(r => setTimeout(r, ms))

test('fechar a seção no meio da abertura devolve todas as chapas ao repouso', async () => {
  const chapas = Array.from({ length: 206 }, () => ({ z: 0 }))
  explodir(chapas, 0.1, 0.2, 0.004)
  await esperar(80)
  explodir(chapas, 0, 0.1, 0)
  await esperar(1300)
  expect(chapas.filter(c => Math.abs(c.z) > 1e-6)).toHaveLength(0)
})

test('marcar, desmarcar e marcar rápido termina no repouso', async () => {
  const pos = { z: 0.1 }
  const esc = { x: 1, y: 1 }
  assentar(pos, esc, 0.1, 0.3)
  await esperar(100)
  assentar(pos, esc, 0.1, 0.3)
  await esperar(600)
  expect(pos.z).toBeCloseTo(0.1, 6)
  expect([esc.x, esc.y]).toEqual([1, 1])
})

test('concluir durante a abertura da seção termina no repouso da seção aberta', async () => {
  const pos = { z: 0 }
  explodir([pos], 0.1, 0.3, 0)
  await esperar(60)
  assentar(pos, { x: 1, y: 1 }, 0.1, 0.3)
  await esperar(700)
  expect(pos.z).toBeCloseTo(0.1, 6)
})
