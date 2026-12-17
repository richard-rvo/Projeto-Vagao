/** Pergunta o que exportar: só a página aberta (como sempre) ou o relatório completo. */
export function ExportarPdf({ noReport, onEscolher, onFechar }: { noReport: boolean; onEscolher(tudo: boolean): void; onFechar(): void }) {
  return (
    <div className="modal" onMouseDown={e => { if (e.target === e.currentTarget) onFechar() }} onKeyDown={e => { if (e.key === 'Escape') onFechar() }}>
      <div className="editor opcoes-pdf" role="dialog" aria-modal="true" aria-label="Exportar PDF">
        <h2>Exportar PDF</h2>
        <div className="opcoes">
          <button className="btn" autoFocus onClick={() => onEscolher(false)}>
            <b>{noReport ? 'Só esta página' : 'Só o report'}</b>
            <span>{noReport ? 'O report do vagão aberto, numa folha.' : 'O report do vagão aberto, numa folha (a tela volta ao normal depois).'}</span>
          </button>
          <button className="btn primario" onClick={() => onEscolher(true)}>
            <b>Tudo</b>
            <span>4 folhas: 3D com o avanço dos vagões, timeline da contingência e o report de cada vagão.</span>
          </button>
        </div>
        <div className="botoes"><span /><button className="btn" onClick={onFechar}>Cancelar</button></div>
      </div>
    </div>
  )
}
