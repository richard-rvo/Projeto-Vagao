import { describe, expect, it } from 'vitest'
import { diasUteisEntre, montarReport, somarDiasUteis } from './report'
import type { Chapa, EstadoSalvo } from './tipos'

const chapas: Chapa[] = Array.from({ length: 176 }, (_, i) =>
  ({ id: `F-L1-C${i}`, secaoId: 'F', subId: null, linha: 1, coluna: i + 1, modelo: 'A' }))

function estadoCom(porDia: Record<string, number>): EstadoSalvo {
  const e: EstadoSalvo = { versao: 2, carro: 'QC-02', chapas: {}, desvios: {}, ultimoBackup: null }
  let i = 0
  for (const [dia, n] of Object.entries(porDia))
    for (let k = 0; k < n; k++) e.chapas[chapas[i++].id] = { status: 'substituida', data: dia, obs: '' }
  return e
}

const plano = [
  ...['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11'].map(dia => ({ dia, planejado: 9, ocorrencia: '' })),
  ...['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-21', '2026-12-22'].map(dia => ({ dia, planejado: 18, ocorrencia: '' })),
  { dia: '2026-12-23', planejado: 5, ocorrencia: '' },
]

describe('report (cenário do OPR REV01, 11/12)', () => {
  const r = montarReport(chapas, estadoCom({ '2026-12-07': 9, '2026-12-09': 14, '2026-12-10': 9 }), plano, '2026-12-11')
  it('avanço real × previsto', () => {
    expect(r.feitas).toBe(32)
    expect(r.realPct).toBe(18.2)
    expect(r.previstoPct).toBe(25.6)
    expect(r.desvioPP).toBe(-7.4)
    expect(r.desvioChapas).toBe(-13)
    expect(r.situacao).toBe('atrasado')
  })
  it('término do plano e ritmo', () => {
    expect(r.terminoPlano).toBe('2026-12-23')
    expect(r.media).toBe(6.4)
    expect(r.ritmoNecessario).toBe(18)
    expect(r.tendencia).toBe(somarDiasUteis('2026-12-11', 23))
  })
  it('curva S não mostra real no futuro', () => {
    expect(r.serie.find(p => p.dia === '2026-12-14')?.realPct).toBeNull()
    expect(r.serie.at(-1)?.planPct).toBe(100)
  })
})

describe('dias úteis', () => {
  it('pula o fim de semana', () => {
    expect(somarDiasUteis('2026-12-11', 1)).toBe('2026-12-14')
    expect(diasUteisEntre('2026-12-07', '2026-12-14')).toBe(5)
  })
})

describe('escopo do report', () => {
  it('Vagão 02: 176 chapas de fundo (sem a fileira sob a comporta)', async () => {
    const { VAGAO_POR_ID, vagaoAberto } = await import('../dados/vagoes')
    const { foraDoReport } = await import('../dados/secoes')
    const v = vagaoAberto(VAGAO_POR_ID['vagao-02'])
    expect(v.chapas).toHaveLength(212)
    expect(v.chapas.filter(c => !foraDoReport(c))).toHaveLength(176)
  })
})

describe('plano pela timeline', async () => {
  const { gerarPlano } = await import('./report')
  it('distribui o total pelos dias úteis, sem Natal e Ano Novo', () => {
    const p = gerarPlano('2026-12-14', '2027-01-07', 176)
    expect(p.map(l => l.dia)).not.toContain('2026-12-25')
    expect(p.map(l => l.dia)).not.toContain('2027-01-01')
    expect(p.map(l => l.dia)).not.toContain('2026-12-19')
    expect(p.reduce((n, l) => n + l.planejado, 0)).toBe(176)
    expect(p).toHaveLength(17)
    expect(Math.max(...p.map(l => l.planejado)) - Math.min(...p.map(l => l.planejado))).toBeLessThanOrEqual(1)
  })
  it('período sem dia útil não gera plano', () => {
    expect(gerarPlano('2026-12-19', '2026-12-20', 10)).toEqual([])
  })
})
