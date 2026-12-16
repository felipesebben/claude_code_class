import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { RepositoryProvider } from '../../data/RepositoryProvider'
import type { RoundItem, RoundSummary, Topic } from '../../domain/types'
import { makeRepository } from '../../test/renderApp'
import { ResultView } from './ResultPage'

function item(n: number, topic: Topic, correct: boolean): RoundItem {
  return {
    id: `x-${n}`,
    level: 'beginner',
    topic,
    statement: `Afirmação número ${n} com \`código\`.`,
    answer: true,
    userAnswer: correct,
    correct,
    explanation: `Explicação ${n}.`,
    sourceUrl: `https://code.claude.com/docs/en/page-${n}`,
  }
}

const summary: RoundSummary = {
  roundId: 'r1',
  mode: 'beginner',
  score: 8,
  finishedAt: '2026-12-16T12:00:00.000Z',
  items: [
    ...Array.from({ length: 6 }, (_, i) => item(i + 1, 'fundamentals', true)),
    item(7, 'fundamentals', false),
    item(8, 'daily-use', true),
    item(9, 'daily-use', true),
    item(10, 'daily-use', false),
  ],
}

function renderResult(s = summary) {
  const user = userEvent.setup()
  render(
    <RepositoryProvider repository={makeRepository()}>
      <MemoryRouter>
        <ResultView summary={s} />
      </MemoryRouter>
    </RepositoryProvider>,
  )
  return { user }
}

describe('ResultView', () => {
  it('shows the score and the band message', () => {
    renderResult()
    expect(screen.getByText('8 de 10')).toBeInTheDocument()
    expect(screen.getByText('Excelente! Que tal tentar o próximo nível?')).toBeInTheDocument()
  })

  it('suggests the next level after ≥ 8 in Iniciante', () => {
    renderResult()
    expect(screen.getByRole('link', { name: 'Intermediário' })).toHaveAttribute(
      'href',
      '/quiz/intermediate',
    )
  })

  it('shows the score for each topic present', () => {
    renderResult()
    const list = screen.getByRole('heading', { name: 'Placar por tema' }).nextElementSibling!
    const rows = within(list as HTMLElement).getAllByRole('listitem')
    expect(rows.map((r) => r.textContent)).toEqual([
      'Fundamentos e negócio6/7 acertos',
      'Uso diário2/3 acertos',
    ])
  })

  it('reviews only the wrong answers', () => {
    renderResult()
    expect(screen.getByRole('heading', { name: 'Revise os erros (2)' })).toBeInTheDocument()
    const review = screen.getByRole('heading', { name: /Revise os erros/ }).nextElementSibling!
    const items = within(review as HTMLElement).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items[0]).toHaveTextContent('Afirmação número 7 com código.')
    expect(items[0]).toHaveTextContent('Você respondeu falso. A afirmação é verdadeira.')
    expect(items[1]).toHaveTextContent('Afirmação número 10')
    expect(screen.queryByText(/Afirmação número 1 /)).toBeNull()
  })

  it('says when there is nothing to review', () => {
    renderResult({
      ...summary,
      score: 10,
      items: summary.items.map((i) => ({ ...i, correct: true })),
    })
    expect(screen.getByText('Gabaritou!')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Nenhum erro para revisar' })).toBeInTheDocument()
  })
})

describe('PublishDialog', () => {
  it('validates the nickname and shows the error', async () => {
    const { user } = renderResult()
    await user.click(screen.getByRole('button', { name: 'Publicar no ranking' }))
    const dialog = screen.getByRole('dialog', { name: 'Publicar no ranking' })
    const input = within(dialog).getByLabelText('Apelido')
    await user.clear(input)
    await user.type(input, 'ab')
    await user.click(within(dialog).getByRole('button', { name: 'Publicar' }))

    const alert = within(dialog).getByRole('alert')
    expect(alert).toHaveTextContent('O apelido precisa ter de 3 a 20 caracteres.')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input.getAttribute('aria-describedby')).toContain(alert.id)
  })

  it('warns that the nickname and score become public', async () => {
    const { user } = renderResult()
    await user.click(screen.getByRole('button', { name: 'Publicar no ranking' }))
    expect(screen.getByText(/Seu apelido e sua nota ficarão públicos/)).toBeInTheDocument()
  })
})
