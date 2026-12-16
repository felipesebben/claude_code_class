import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { App } from '../App'
import { createLocalRepository, memoryStorage } from '../data/localRepository'
import type { QuizRepository } from '../data/QuizRepository'
import { RepositoryProvider } from '../data/RepositoryProvider'
import { counter, makeQuestions, seeded, ticking } from './fixtures'

export const testQuestions = makeQuestions()
export const answerOf = (id: string) => testQuestions.find((q) => q.id === id)!.answer
export const questionByStatement = (text: string) =>
  testQuestions.find((q) => q.statement.replaceAll('`', '') === text)!

export function makeRepository(): QuizRepository {
  return createLocalRepository({
    questions: testQuestions,
    storage: memoryStorage(),
    rng: seeded(7),
    now: ticking(),
    newId: counter('round'),
  })
}

export function renderApp(path = '/', repository = makeRepository()) {
  const user = userEvent.setup()
  const view = render(
    <RepositoryProvider repository={repository}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </RepositoryProvider>,
  )
  return { user, repository, ...view }
}
