import { useRef } from 'react'
import { useApp } from '../app/store'
import { hojeISO } from '../dominio/estado'
import { diasDesdeBackup } from '../dominio/persistencia'

export function Backup() {
  const estado = useApp(s => s.estado)
  const arquivo = useRef<HTMLInputElement>(null)
  const dias = diasDesdeBackup(estado, hojeISO())

  const exportar = () => {
    const { nome, texto } = useApp.getState().exportar()
    const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = nome
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const importar = async (f: File | undefined) => {
    if (!f) return
    useApp.getState().importar(await f.text())
    if (arquivo.current) arquivo.current.value = ''
  }

  const selo = dias === null ? 'Sem backup' : dias === 0 ? 'Backup feito hoje' : `Último backup há ${dias} dia${dias === 1 ? '' : 's'}`
  return (
    <div className="backup">
      <span className={'selo' + (dias === null || dias >= 7 ? ' alerta' : '')}>{selo}</span>
      <button className="btn" onClick={exportar}>Exportar backup</button>
      <button className="btn" onClick={() => arquivo.current?.click()}>Importar</button>
      <input ref={arquivo} type="file" accept="application/json,.json" hidden onChange={e => importar(e.target.files?.[0])} />
    </div>
  )
}
