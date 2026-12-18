import { SECAO_DE, useApp } from '../app/store'
import { chapasDoReport, pacotes, plano } from '../dados/cronograma'
import { VAGAO_POR_ID } from '../dados/vagoes'
import { montarAvanco, type Avanco, type Marcas } from '../dominio/avanco'
import { hojeISO, registro } from '../dominio/estado'
import { rotuloStatus } from '../dominio/progresso'
import type { Chapa } from '../dominio/tipos'
import { dataBR, pctBR } from './formatos'

/** CSV para planilha (Excel em português): separador ";" e aspas quando preciso. */
export function csv(linhas: (string | number)[][]): string {
  const campo = (v: string | number) => {
    // texto que começa com =, +, - ou @ viraria fórmula no Excel
    const s = typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v)
    return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return linhas.map(l => l.map(campo).join(';')).join('\r\n')
}

export function linhasCsv(nome: string, a: Avanco, chapas: Chapa[], m: Marcas): (string | number)[][] {
  return [
    ['Report', nome], ['Emitido em', dataBR(hojeISO())], ['Situação', a.situacao],
    ['Avanço real', pctBR(a.realPct)], ['Previsto', pctBR(a.previstoPct)], ['Desvio', pctBR(a.desvioPct)], ['Desvio (chapas)', a.desvioChapas],
    ['Chapas concluídas', a.feitas], ['Total', a.total],
    [],
    ['Dia', 'Previsto', 'Real', 'Desvio', 'Desvios'],
    ...a.dias.filter(d => d.real !== null || d.texto).map(d => [dataBR(d.dia), d.previsto ?? '', d.real ?? '', d.desvio ?? '', d.texto]),
    [],
    ['Chapa', 'Seção', 'Status', 'Data', 'Observação'],
    ...chapas.map(c => {
      const r = registro(m, c.id)
      const s = SECAO_DE[c.id]
      return [c.id, s.nome, rotuloStatus(r.status, s.acao), dataBR(r.data), r.obs]
    }),
  ]
}

export function baixarCsv(vagaoId: string) {
  const { dados } = useApp.getState()
  const marcas = dados.chapas[vagaoId] ?? {}
  const hoje = hojeISO()
  const a = montarAvanco(plano(vagaoId), pacotes(vagaoId), marcas, dados.diario[vagaoId] ?? {}, hoje)
  const texto = csv(linhasCsv(VAGAO_POR_ID[vagaoId].nome, a, chapasDoReport(vagaoId), marcas))
  const url = URL.createObjectURL(new Blob(['﻿' + texto], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `report-${vagaoId}-${hoje}.csv`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
