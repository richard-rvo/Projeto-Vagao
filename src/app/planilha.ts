import { lerRemoto, type Dados, type Op } from '../dominio/dados'

/** App da Web da planilha (planilha/README.md). VITE_SHEETS_URL='' desliga: o site guarda só no navegador. */
export const URL_PLANILHA: string = import.meta.env.VITE_SHEETS_URL
  ?? 'https://script.google.com/macros/s/AKfycbxz6IspGE7key3GqZYkk3x087y3k8UdJmVw82_s9PqEU84YwdEY_F4-_I--vDjQmPgY-A/exec'

export const ativo = typeof window !== 'undefined' && import.meta.env.MODE !== 'test' && !!URL_PLANILHA

const LOTE = 500
const prazo = () => AbortSignal.timeout(15_000)

/** O script respondeu com um erro (texto pronto para mostrar). */
export class ErroDoScript extends Error {}
/** A planilha recusou a senha (errada, ou trocada na aba Config). */
export class SenhaIncorreta extends ErroDoScript {}

/** Lança se a resposta não for o JSON do script (ex.: tela de login do Google) ou se vier `erro`. */
export function interpretar(corpo: string): unknown {
  const r = JSON.parse(corpo) as { erro?: string } | null
  if (r?.erro === 'Senha incorreta.') throw new SenhaIncorreta(r.erro)
  if (r?.erro) throw new ErroDoScript(r.erro)
  if (!r || typeof r !== 'object') throw new Error('Resposta inesperada da planilha.')
  return r
}

async function resposta(r: Response) {
  if (!r.ok) throw new Error(`A planilha respondeu ${r.status}.`)
  return interpretar(await r.text())
}

export async function ler(f: typeof fetch = fetch, url = URL_PLANILHA): Promise<Dados> {
  return lerRemoto(await resposta(await f(url, { cache: 'no-store', signal: prazo() })))
}

// text/plain evita a pré-consulta do CORS, que o Apps Script não responde
const enviar = (f: typeof fetch, url: string, corpo: object) => f(url, {
  method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo), signal: prazo(),
})

/** Confere a senha de edição na planilha; lança `SenhaIncorreta` se estiver errada. */
export async function entrar(senha: string, f: typeof fetch = fetch, url = URL_PLANILHA): Promise<void> {
  await resposta(await enviar(f, url, { acao: 'entrar', senha }))
}

export async function gravar(ops: Op[], senha: string, f: typeof fetch = fetch, url = URL_PLANILHA): Promise<void> {
  for (let i = 0; i < ops.length; i += LOTE) await resposta(await enviar(f, url, { senha, ops: ops.slice(i, i + LOTE) }))
}
