import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from './App'
import { ConfigError } from './components/ConfigError'
import { createRepository } from './data'
import { RepositoryProvider } from './data/RepositoryProvider'
import './styles/global.css'

const result = createRepository()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {result.ok ? (
      <RepositoryProvider repository={result.repository}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </RepositoryProvider>
    ) : (
      <ConfigError message={result.error} />
    )}
  </StrictMode>,
)
