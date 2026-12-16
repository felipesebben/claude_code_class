import { Footer } from './Footer'
import ui from './ui.module.css'

/** Shown instead of the app when the data source is misconfigured (PRD 11.8). */
export function ConfigError({ message }: { message: string }) {
  return (
    <>
      <main className={ui.page}>
        <div className={`${ui.card} ${ui.stack}`} role="alert">
          <h1 className={ui.title}>Erro de configuração</h1>
          <p>{message}</p>
          <p className={ui.muted}>Confira o arquivo .env e reinicie o servidor.</p>
        </div>
      </main>
      <Footer />
    </>
  )
}
