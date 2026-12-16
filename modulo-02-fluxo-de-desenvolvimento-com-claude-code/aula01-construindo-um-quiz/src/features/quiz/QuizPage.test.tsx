import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { answerOf, questionByStatement, renderApp } from '../../test/renderApp'

async function startRound() {
  const view = renderApp('/quiz/beginner')
  await screen.findByText('Pergunta 1 de 10')
  return view
}

function currentQuestion() {
  const text = document.getElementById('statement')!.textContent!
  return questionByStatement(text)
}

describe('QuizPage', () => {
  it('focuses the question card when the round starts', async () => {
    await startRound()
    expect(document.activeElement).toHaveAttribute('aria-labelledby', 'statement')
  })

  it('locks both buttons after answering and shows the feedback', async () => {
    const { user } = await startRound()
    const q = currentQuestion()
    await user.click(screen.getByRole('button', { name: 'Verdadeiro' }))

    expect(await screen.findByText(q.answer ? 'Você acertou' : 'Você errou')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Verdadeiro' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Falso' })).toBeDisabled()
    expect(screen.getByText(/A afirmação é/)).toHaveTextContent(
      q.answer ? 'A afirmação é verdadeira.' : 'A afirmação é falsa.',
    )
    expect(screen.getByText(q.explanation)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Ler na documentação/ })).toHaveAttribute(
      'href',
      q.sourceUrl,
    )
  })

  it('announces the feedback in a polite live region and moves focus to it', async () => {
    const { user } = await startRound()
    await user.keyboard('f')
    const verdict = await screen.findByText(/Você (acertou|errou)/)
    const live = verdict.closest('[aria-live="polite"]')
    expect(live).not.toBeNull()
    await waitFor(() => expect(live!.firstElementChild).toHaveFocus())
  })

  it('answers with V and F while the card has focus', async () => {
    const { user } = await startRound()
    const q = currentQuestion()
    await user.keyboard('v')
    expect(await screen.findByText(answerOf(q.id) ? 'Você acertou' : 'Você errou')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Verdadeiro' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('ignores V and F when focus is outside the card (WCAG 2.1.4)', async () => {
    const { user } = await startRound()
    screen.getByRole('link', { name: 'Histórico' }).focus()
    await user.keyboard('vf')
    expect(screen.queryByText(/Você (acertou|errou)/)).toBeNull()
    expect(screen.getByRole('button', { name: 'Verdadeiro' })).toBeEnabled()
  })

  it('Enter on the feedback moves to the next question', async () => {
    const { user } = await startRound()
    await user.keyboard('v')
    await screen.findByText(/Você (acertou|errou)/)
    await user.keyboard('{Enter}')
    expect(await screen.findByText('Pergunta 2 de 10')).toBeInTheDocument()
    await waitFor(() =>
      expect(document.activeElement).toHaveAttribute('aria-labelledby', 'statement'),
    )
  })

  it('Enter on the documentation link does not advance', async () => {
    const { user } = await startRound()
    await user.keyboard('v')
    const link = await screen.findByRole('link', { name: /Ler na documentação/ })
    link.focus()
    await user.keyboard('{Enter}')
    expect(screen.getByText('Pergunta 1 de 10')).toBeInTheDocument()
  })

  it('plays 10 questions and opens the result', async () => {
    const { user } = await startRound()
    for (let i = 1; i <= 10; i++) {
      await screen.findByText(`Pergunta ${i} de 10`)
      await user.keyboard('v')
      await screen.findByText(/Você (acertou|errou)/)
      await user.keyboard('{Enter}')
    }
    expect(await screen.findByRole('heading', { level: 1, name: 'Resultado' })).toBeInTheDocument()
    expect(screen.getByText(/de 10$/)).toBeInTheDocument()
  })

  it('asks for confirmation before leaving the round', async () => {
    const { user } = await startRound()
    await user.click(screen.getByRole('button', { name: 'Sair da rodada' }))
    const dialog = screen.getByRole('dialog', { name: 'Sair da rodada?' })
    await user.click(within(dialog).getByRole('button', { name: 'Continuar jogando' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByText('Pergunta 1 de 10')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Sair da rodada' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sair' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Quiz Claude Code' }),
    ).toBeInTheDocument()
  })
})
