import { expect, test } from 'vitest'
import type { Op } from '../dominio/dados'
import { gravar, interpretar, ler } from './planilha'

const op: Op = { aba: 'Diario', vagao: 'vagao-02', dia: '2026-12-16', planejado: null, desvio: 'a' }
const responde = (corpo: string, status = 200) => (async () => new Response(corpo, { status })) as typeof fetch

test('resposta que não é a planilha é erro', async () => {
  expect(() => interpretar('<!DOCTYPE html><title>Login</title>')).toThrow()
  expect(() => interpretar('{"erro":"x"}')).toThrow()
  await expect(ler(responde('{"chapas":[],"diario":[]}', 500), 'https://x')).rejects.toThrow()
  await expect(ler(responde('{"chapas":[],"diario":[]}'), 'https://x')).resolves.toEqual({ chapas: {}, diario: {} })
})

test('gravar manda texto puro e falha com erro do script', async () => {
  let init: RequestInit | undefined
  const ok = async (_: unknown, i?: RequestInit) => { init = i; return new Response('{"ok":true}') }
  await gravar([op], ok as typeof fetch, 'https://x')
  expect(init).toMatchObject({ method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' } })
  await expect(gravar([op], responde('{"erro":"x"}'), 'https://x')).rejects.toThrow()
})

test('gravar divide em lotes de 500', async () => {
  const lotes: number[] = []
  const conta = async (_: unknown, i?: RequestInit) => { lotes.push(JSON.parse(i!.body as string).ops.length); return new Response('{"ok":true}') }
  await gravar(Array(1001).fill(op), conta as typeof fetch, 'https://x')
  expect(lotes).toEqual([500, 500, 1])
})
