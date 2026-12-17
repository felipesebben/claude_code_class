import questions from '../../data/questions.json'
import type { Question } from '../domain/types'
import { createLocalRepository } from './localRepository'
import type { QuizRepository } from './QuizRepository'
import { createSupabaseClient } from './supabaseClient'
import { createSupabaseRepository } from './supabaseRepository'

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
    const url = env.VITE_SUPABASE_URL?.trim()
    const key = env.VITE_SUPABASE_ANON_KEY?.trim()
    if (!url || !key) {
      return {
        ok: false,
        error:
          'Configuração do Supabase incompleta: defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.',
      }
    }
    return {
      ok: true,
      source,
      repository: createSupabaseRepository(createSupabaseClient(url, key)),
    }
  }
  return {
    ok: false,
    error: `VITE_DATA_SOURCE inválido: "${source}". Use "local" ou "supabase".`,
  }
}
