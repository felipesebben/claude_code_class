import questions from '../../data/questions.json'
import type { Question } from '../domain/types'
import { createLocalRepository } from './localRepository'
import type { QuizRepository } from './QuizRepository'

export type DataSource = 'local' | 'supabase'

export type RepositoryResult =
  { ok: true; repository: QuizRepository; source: DataSource } | { ok: false; error: string }

/** Picks the implementation from VITE_DATA_SOURCE (PRD 11.3, 11.8). */
export function createRepository(env: ImportMetaEnv = import.meta.env): RepositoryResult {
  const source = (env.VITE_DATA_SOURCE ?? 'local') as string
  if (source === 'local') {
    return {
      ok: true,
      source,
      repository: createLocalRepository({ questions: questions as Question[] }),
    }
  }
  if (source === 'supabase') {
    // Phase 3 adds the Supabase repository.
    return {
      ok: false,
      error: 'O modo supabase ainda não foi implementado. Use VITE_DATA_SOURCE=local.',
    }
  }
  return {
    ok: false,
    error: `VITE_DATA_SOURCE inválido: "${source}". Use "local" ou "supabase".`,
  }
}
