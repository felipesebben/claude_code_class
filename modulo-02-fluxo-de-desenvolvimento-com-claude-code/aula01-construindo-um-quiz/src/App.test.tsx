import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from './test/renderApp'

describe('App', () => {
  it('renders the home page with the four modes', () => {
    renderApp('/')
    expect(screen.getByRole('heading', { level: 1, name: 'Quiz Claude Code' })).toBeInTheDocument()
    for (const name of ['Iniciante', 'Intermediário', 'Avançado', 'Misto']) {
      expect(screen.getByRole('link', { name: new RegExp(`^${name}`) })).toHaveAttribute(
        'href',
        expect.stringMatching(/^\/quiz\//),
      )
    }
  })

  it('shows the non-affiliation notice in the footer', () => {
    renderApp('/')
    expect(screen.getByRole('contentinfo')).toHaveTextContent(/sem afiliação com a Anthropic/)
  })

  it('redirects unknown routes and modes to the home page', () => {
    renderApp('/quiz/expert')
    expect(screen.getByRole('heading', { level: 1, name: 'Quiz Claude Code' })).toBeInTheDocument()
  })
})
