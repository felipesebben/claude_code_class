import { Component, type ErrorInfo, type ReactNode } from 'react'
import ui from './ui.module.css'

interface State {
  error: Error | null
}

/** Last-resort fallback so a render error shows a message instead of a blank page. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unexpected render error', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <main className={ui.page}>
        <div className={`${ui.card} ${ui.stack}`} role="alert">
          <h1 className={ui.title}>Algo deu errado</h1>
          <p className={ui.muted}>Recarregue a página para tentar de novo.</p>
          <p>
            <a href="/">Voltar ao início</a>
          </p>
        </div>
      </main>
    )
  }
}
