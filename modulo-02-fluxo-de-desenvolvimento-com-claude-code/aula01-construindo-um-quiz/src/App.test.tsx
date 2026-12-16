import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { App } from './App'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('App', () => {
  it('renders the home page at /', () => {
    renderAt('/')
    expect(screen.getByRole('heading', { level: 1, name: 'Quiz Claude Code' })).toBeInTheDocument()
  })

  it('shows the non-affiliation notice in the footer', () => {
    renderAt('/')
    expect(screen.getByRole('contentinfo')).toHaveTextContent(/sem afiliação com a Anthropic/)
  })

  it('redirects unknown routes to the home page', () => {
    renderAt('/nao-existe')
    expect(screen.getByRole('heading', { level: 1, name: 'Quiz Claude Code' })).toBeInTheDocument()
  })
})
