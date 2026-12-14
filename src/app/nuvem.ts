import { createClient, type Session } from '@supabase/supabase-js'
import type { EstadoSalvo } from '../dominio/tipos'

/**
 * Banco do report (Supabase). Ler é público; gravar exige login (regras no banco:
 * supabase/schema.sql). A chave publicável pode ficar no código: ela não dá escrita sozinha.
 */
const URL = import.meta.env.VITE_SUPABASE_URL ?? 'https://gkmccerdydouxnglyhhr.supabase.co'
const CHAVE = import.meta.env.VITE_SUPABASE_KEY ?? 'sb_publishable_a-_dH2W-l5iwlQUnj3gmog_D6wItXxB'

export const ativo = typeof window !== 'undefined' && import.meta.env.MODE !== 'test'
export const sb = ativo ? createClient(URL, CHAVE) : null

export interface LinhaPlano { dia: string; planejado: number; ocorrencia: string }

export async function sessaoAtual(): Promise<Session | null> {
  if (!sb) return null
  const { data } = await sb.auth.getSession()
  return data.session
}

export function aoMudarSessao(fn: (s: Session | null) => void) {
  sb?.auth.onAuthStateChange((_e, s) => fn(s))
}

export async function entrar(email: string, senha: string): Promise<string | null> {
  if (!sb) return 'Banco indisponível.'
  const { error } = await sb.auth.signInWithPassword({ email, password: senha })
  return error ? 'E-mail ou senha incorretos.' : null
}

export async function sair() { await sb?.auth.signOut() }

/** Estados salvos no banco, por vagão (os que ainda não foram gravados não vêm). */
export async function lerEstados(): Promise<Record<string, unknown>> {
  if (!sb) return {}
  const { data, error } = await sb.from('estados').select('vagao_id,dados')
  if (error) throw error
  return Object.fromEntries((data ?? []).map(l => [l.vagao_id as string, l.dados]))
}

export async function gravarEstado(vagaoId: string, e: EstadoSalvo, quem: string | null) {
  if (!sb) return
  const { error } = await sb.from('estados')
    .upsert({ vagao_id: vagaoId, dados: e, atualizado_em: new Date().toISOString(), atualizado_por: quem })
  if (error) throw error
}

export async function lerPlano(): Promise<Record<string, LinhaPlano[]>> {
  if (!sb) return {}
  const { data, error } = await sb.from('plano').select('vagao_id,dia,planejado,ocorrencia').order('dia')
  if (error) throw error
  const out: Record<string, LinhaPlano[]> = {}
  for (const l of data ?? []) (out[l.vagao_id] ??= []).push({ dia: l.dia, planejado: l.planejado, ocorrencia: l.ocorrencia })
  return out
}

export async function gravarLinhaPlano(vagaoId: string, l: LinhaPlano) {
  if (!sb) return
  const { error } = await sb.from('plano').upsert({ vagao_id: vagaoId, ...l })
  if (error) throw error
}

export async function apagarLinhaPlano(vagaoId: string, dia: string) {
  if (!sb) return
  const { error } = await sb.from('plano').delete().eq('vagao_id', vagaoId).eq('dia', dia)
  if (error) throw error
}

/** Troca o plano inteiro do vagão (gerar pela timeline). */
export async function substituirPlano(vagaoId: string, linhas: LinhaPlano[]) {
  if (!sb) return
  const del = await sb.from('plano').delete().eq('vagao_id', vagaoId)
  if (del.error) throw del.error
  if (!linhas.length) return
  const { error } = await sb.from('plano').insert(linhas.map(l => ({ vagao_id: vagaoId, ...l })))
  if (error) throw error
}
