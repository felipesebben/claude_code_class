import type { ReactNode } from 'react'
import type { QuizRepository } from './QuizRepository'
import { RepositoryContext } from './repositoryContext'

export function RepositoryProvider({
  repository,
  children,
}: {
  repository: QuizRepository
  children: ReactNode
}) {
  return <RepositoryContext.Provider value={repository}>{children}</RepositoryContext.Provider>
}
