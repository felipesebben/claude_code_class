import { createContext, useContext } from 'react'
import type { QuizRepository } from './QuizRepository'

export const RepositoryContext = createContext<QuizRepository | null>(null)

export function useRepository(): QuizRepository {
  const repository = useContext(RepositoryContext)
  if (!repository) throw new Error('useRepository must be used inside RepositoryProvider')
  return repository
}
