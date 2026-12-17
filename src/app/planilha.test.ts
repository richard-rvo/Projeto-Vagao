import { expect, test } from 'vitest'
import type { Op } from '../dominio/dados'
import { SenhaIncorreta, entrar, gravar, interpretar, ler } from './planilha'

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
  await gravar([op], 'abc', ok as typeof fetch, 'https://x')
  expect(init).toMatchObject({ method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' } })
  expect(JSON.parse(init!.body as string)).toMatchObject({ senha: 'abc', ops: [op] })
  await expect(gravar([op], 'abc', responde('{"erro":"x"}'), 'https://x')).rejects.toThrow()
})

test('gravar divide em lotes de 500', async () => {
  const lotes: number[] = []
  const conta = async (_: unknown, i?: RequestInit) => { lotes.push(JSON.parse(i!.body as string).ops.length); return new Response('{"ok":true}') }
  await gravar(Array(1001).fill(op), 'abc', conta as typeof fetch, 'https://x')
  expect(lotes).toEqual([500, 500, 1])
})

test('senha errada é um erro à parte, para travar a edição de novo', async () => {
  await expect(entrar('1', responde('{"erro":"Senha incorreta."}'), 'https://x')).rejects.toBeInstanceOf(SenhaIncorreta)
  await expect(gravar([op], '1', responde('{"erro":"Senha incorreta."}'), 'https://x')).rejects.toBeInstanceOf(SenhaIncorreta)
  await expect(entrar('1', responde('{"erro":"Muitas tentativas."}'), 'https://x')).rejects.not.toBeInstanceOf(SenhaIncorreta)
  await expect(entrar('1', responde('{"ok":true}'), 'https://x')).resolves.toBeUndefined()
})
