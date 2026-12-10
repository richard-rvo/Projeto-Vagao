import { beforeEach, describe, expect, test } from 'vitest'
import { definirStatus, estadoVazio } from './estado'
import { CHAVE, carregar, diasDesdeBackup, exportar, importar, salvar } from './persistencia'

const IDS = new Set(['A', 'B', 'C'])

beforeEach(() => localStorage.clear())

describe('carregar / salvar', () => {
  test('sem dados devolve estado vazio sem aviso', () => {
    expect(carregar(localStorage, IDS)).toEqual({ estado: estadoVazio() })
  })
  test('salvar e carregar devolve o mesmo estado', () => {
    const e = definirStatus(estadoVazio(), 'A', 'concluida', '2026-12-03')
    salvar(localStorage, e)
    expect(carregar(localStorage, IDS).estado).toEqual(e)
  })
  test('dados corrompidos: estado vazio, aviso e cópia do texto bruto', () => {
    localStorage.setItem(CHAVE, '{quebrado')
    const r = carregar(localStorage, IDS)
    expect(r.estado).toEqual(estadoVazio())
    expect(r.aviso).toBeTruthy()
    expect(localStorage.getItem(CHAVE + ':corrompido')).toBe('{quebrado')
  })
  test('versão desconhecida é tratada como corrompida', () => {
    const bruto = JSON.stringify({ ...estadoVazio(), versao: 3 })
    localStorage.setItem(CHAVE, bruto)
    const r = carregar(localStorage, IDS)
    expect(r.estado).toEqual(estadoVazio())
    expect(localStorage.getItem(CHAVE + ':corrompido')).toBe(bruto)
  })
  test('IDs que não existem mais são descartados com aviso', () => {
    salvar(localStorage, definirStatus(definirStatus(estadoVazio(), 'A', 'concluida', '2026-12-01'), 'Z', 'concluida', '2026-12-01'))
    const r = carregar(localStorage, IDS)
    expect(Object.keys(r.estado.chapas)).toEqual(['A'])
    expect(r.aviso).toContain('1 chapa')
  })
  test('IDs antigos são migrados, sem aviso, e o texto original fica guardado', () => {
    salvar(localStorage, definirStatus(estadoVazio(), 'velho-C', 'concluida', '2026-12-01'))
    const bruto = localStorage.getItem(CHAVE)
    const r = carregar(localStorage, IDS, id => (id === 'velho-C' ? 'C' : id))
    expect(r.estado.chapas.C).toEqual({ status: 'concluida', data: '2026-12-01', obs: '' })
    expect(r.aviso).toBeUndefined()
    expect(localStorage.getItem(CHAVE + ':antes-migracao')).toBe(bruto)
  })
})

describe('exportar / importar', () => {
  test('exportar marca a data do backup', () => {
    const r = exportar(estadoVazio(), '2026-12-09')
    expect(r.estado.ultimoBackup).toBe('2026-12-09')
    expect(JSON.parse(r.texto).ultimoBackup).toBe('2026-12-09')
  })
  test('importar o que foi exportado devolve o mesmo estado', () => {
    const e = definirStatus(estadoVazio(), 'B', 'em-andamento', '2026-12-01')
    const { texto, estado } = exportar(e, '2026-12-09')
    expect(importar(texto, IDS)).toEqual({ ok: true, estado })
  })
  test('importar migra IDs antigos de backups', () => {
    const t = JSON.stringify({ ...estadoVazio(), chapas: { 'velho-A': { status: 'concluida', data: '2026-12-01', obs: 'ok' } } })
    const r = importar(t, IDS, id => id.replace('velho-', ''))
    expect(r.ok && r.estado.chapas.A).toEqual({ status: 'concluida', data: '2026-12-01', obs: 'ok' })
  })
  test('JSON quebrado é recusado', () => {
    expect(importar('{oops', IDS).ok).toBe(false)
  })
  test('status desconhecido é recusado', () => {
    const t = JSON.stringify({ ...estadoVazio(), chapas: { A: { status: 'feito', data: null, obs: '' } } })
    expect(importar(t, IDS).ok).toBe(false)
  })
  test('versão diferente é recusada', () => {
    expect(importar(JSON.stringify({ ...estadoVazio(), versao: 3 }), IDS).ok).toBe(false)
  })
  test('backup de outro carro é recusado quando o vagão é informado', () => {
    const t = exportar(estadoVazio('QC-01'), '2026-12-10').texto
    const r = importar(t, IDS, undefined, 'QC-02')
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.erro).toContain('QC-01')
    expect(importar(t, IDS, undefined, 'QC-01').ok).toBe(true)
  })
  test('desvios e chapas substituídas vão e voltam no backup', () => {
    const e = { ...definirStatus(estadoVazio(), 'A', 'substituida', '2026-12-10'),
      desvios: { 'FUNDO-02': [{ id: 'd1', data: '2026-12-10', texto: 'Furo fora de posição' }] } }
    const { texto, estado } = exportar(e, '2026-12-10')
    expect(importar(texto, IDS)).toEqual({ ok: true, estado })
  })
  test('IDs desconhecidos são ignorados com aviso', () => {
    const t = JSON.stringify({ ...estadoVazio(), chapas: {
      A: { status: 'concluida', data: '2026-12-01', obs: '' },
      B: { status: 'em-andamento', data: null, obs: '' },
      Q: { status: 'concluida', data: '2026-12-01', obs: '' },
    } })
    const r = importar(t, IDS)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(Object.keys(r.estado.chapas).sort()).toEqual(['A', 'B'])
    expect(r.aviso).toContain('1 chapa')
  })
})

describe('versão 1 → 2', () => {
  const v1 = (chapas: Record<string, unknown>) => JSON.stringify({ versao: 1, carro: 'QC-01', ultimoBackup: null, chapas })
  test('migrar recebe a versão salva; o estado sai na versão 2, sem desvios', () => {
    localStorage.setItem(CHAVE, v1({ 'velho-A': { status: 'concluida', data: '2026-12-01', obs: '' } }))
    const vistas: number[] = []
    const r = carregar(localStorage, IDS, (id, versao) => { vistas.push(versao); return id.replace('velho-', '') })
    expect(vistas).toEqual([1])
    expect(r.estado).toMatchObject({ versao: 2, desvios: {}, chapas: { A: { status: 'concluida' } } })
  })
  test('cada vagão lê e grava na sua chave', () => {
    const destino = { chave: 'outro-vagao', carro: 'QC-02' }
    expect(carregar(localStorage, IDS, undefined, destino).estado.carro).toBe('QC-02')
    salvar(localStorage, definirStatus(estadoVazio('QC-02'), 'A', 'concluida', '2026-12-01'), destino.chave)
    expect(localStorage.getItem(CHAVE)).toBeNull()
    expect(carregar(localStorage, IDS, undefined, destino).estado.chapas.A.status).toBe('concluida')
  })
})

describe('diasDesdeBackup', () => {
  test('conta dias desde o último backup', () => {
    expect(diasDesdeBackup({ ...estadoVazio(), ultimoBackup: '2026-12-01' }, '2026-12-09')).toBe(8)
  })
  test('sem backup devolve null', () => {
    expect(diasDesdeBackup(estadoVazio(), '2026-12-09')).toBeNull()
  })
})

describe('um registro ruim não derruba o resto', () => {
  const comDataRuim = () => JSON.stringify({ ...estadoVazio(), chapas: {
    A: { status: 'concluida', data: '20261-12-09', obs: '' },
    B: { status: 'concluida', data: '2026-12-02', obs: '' },
  } })
  test('carregar mantém as outras chapas e limpa só a data inválida', () => {
    localStorage.setItem(CHAVE, comDataRuim())
    const r = carregar(localStorage, IDS)
    expect(r.estado.chapas.B).toEqual({ status: 'concluida', data: '2026-12-02', obs: '' })
    expect(r.estado.chapas.A).toEqual({ status: 'concluida', data: null, obs: '' })
    expect(r.aviso).toContain('data inválida')
  })
  test('importar também repara a data inválida em vez de recusar o arquivo', () => {
    const r = importar(comDataRuim(), IDS)
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.estado.chapas.A.data).toBeNull()
  })
  test('ao descartar IDs desconhecidos no carregamento, guarda uma cópia do texto original', () => {
    salvar(localStorage, definirStatus(definirStatus(estadoVazio(), 'A', 'concluida', '2026-12-01'), 'Z', 'concluida', '2026-12-01'))
    const bruto = localStorage.getItem(CHAVE)
    carregar(localStorage, IDS)
    expect(localStorage.getItem(CHAVE + ':antes-limpeza')).toBe(bruto)
  })
})

describe('seções ligadas no vagão', () => {
  test('vão e voltam no backup; lista inválida ou vazia é ignorada', () => {
    const e = { ...estadoVazio(), secoes: ['LADO-ESQ', 'FUNDO-01'] }
    const { texto } = exportar(e, '2026-12-10')
    const r = importar(texto, IDS)
    expect(r.ok && r.estado.secoes).toEqual(['LADO-ESQ', 'FUNDO-01'])
    for (const secoes of [[], 'FUNDO-01', [1, 2], null]) {
      const t = JSON.stringify({ ...estadoVazio(), secoes })
      const x = importar(t, IDS)
      expect(x.ok && 'secoes' in x.estado).toBe(false)
    }
    const dup = importar(JSON.stringify({ ...estadoVazio(), secoes: ['A1', 'A1', 3] }), IDS)
    expect(dup.ok && dup.estado.secoes).toEqual(['A1'])
  })
})
