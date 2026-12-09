import { useApp } from './app/store'
import { Cena } from './cena/Cena'

if (import.meta.env.DEV) (window as unknown as { useApp: typeof useApp }).useApp = useApp

export default function App() {
  return (
    <div className="app">
      <main id="cena">
        <Cena />
        <div className="topo"><h1 className="titulo">Reparo do Vagão</h1></div>
      </main>
    </div>
  )
}
