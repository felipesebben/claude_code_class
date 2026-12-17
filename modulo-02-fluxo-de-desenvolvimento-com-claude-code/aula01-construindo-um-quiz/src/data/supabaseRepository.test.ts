import migration from '../../supabase/migrations/20261217121835_init.sql?raw'
import { describe, expect, it, vi } from 'vitest'
import { BLOCKED_WORDS } from '../domain/nickname'
import { QuizError } from './QuizRepository'
import { createSupabaseRepository, type SupabaseLike } from './supabaseRepository'

type RpcResult = { data: unknown; error: { code?: string; message: string } | null }

function fakeClient({
  session = null as unknown,
  rpc = (() => Promise.resolve({ data: null, error: null })) as (
    fn: string,
    args?: Record<string, unknown>,
  ) => Promise<RpcResult>,
  signInError = null as unknown,
} = {}) {
  const client = {
    auth: {
      getSession: vi.fn(() => Promise.resolve({ data: { session }, error: null })),
      signInAnonymously: vi.fn(() => Promise.resolve({ error: signInError })),
    },
    rpc: vi.fn(rpc),
  }
  return client satisfies SupabaseLike
}

describe('supabaseRepository', () => {
  it('signs in anonymously once, before the first call, when there is no session', async () => {
    const client = fakeClient({
      rpc: () => Promise.resolve({ data: [], error: null }),
    })
    const repo = createSupabaseRepository(client)
    await Promise.all([repo.listHistory(), repo.listHistory()])
    expect(client.auth.signInAnonymously).toHaveBeenCalledTimes(1)
    expect(client.rpc).toHaveBeenCalledTimes(2)
  })

  it('reuses an existing session', async () => {
    const client = fakeClient({
      session: { user: { id: 'u1' } },
      rpc: () => Promise.resolve({ data: [], error: null }),
    })
    await createSupabaseRepository(client).listHistory()
    expect(client.auth.signInAnonymously).not.toHaveBeenCalled()
  })

  it('fails with a clear message when the anonymous sign-in fails, and retries later', async () => {
    const client = fakeClient({ signInError: { message: 'disabled' } })
    const repo = createSupabaseRepository(client)
    await expect(repo.listHistory()).rejects.toThrow(/sessão/)
    await expect(repo.listHistory()).rejects.toBeInstanceOf(QuizError)
    expect(client.auth.signInAnonymously).toHaveBeenCalledTimes(2)
    expect(client.rpc).not.toHaveBeenCalled()
  })

  it('maps start_round and sends the mode', async () => {
    const client = fakeClient({
      rpc: () =>
        Promise.resolve({
          data: {
            round_id: 'r1',
            questions: [
              { id: 'fun-001', level: 'beginner', topic: 'fundamentals', statement: 'S' },
            ],
          },
          error: null,
        }),
    })
    const result = await createSupabaseRepository(client).startRound('beginner')
    expect(client.rpc).toHaveBeenCalledWith('start_round', { p_mode: 'beginner' })
    expect(result).toEqual({
      roundId: 'r1',
      questions: [{ id: 'fun-001', level: 'beginner', topic: 'fundamentals', statement: 'S' }],
    })
  })

  it('maps feedback and round summaries from snake_case', async () => {
    const item = {
      id: 'fun-001',
      level: 'beginner',
      topic: 'fundamentals',
      statement: 'S',
      user_answer: false,
      correct: false,
      answer: true,
      explanation: 'E',
      source_url: 'https://code.claude.com',
    }
    const client = fakeClient({
      rpc: (fn) =>
        Promise.resolve(
          fn === 'submit_answer'
            ? { data: item, error: null }
            : {
                data: {
                  round_id: 'r1',
                  mode: 'beginner',
                  score: 0,
                  finished_at: '2026-12-17T00:00:00Z',
                  items: [item],
                },
                error: null,
              },
        ),
    })
    const repo = createSupabaseRepository(client)
    expect(await repo.submitAnswer('r1', 'fun-001', false)).toEqual({
      correct: false,
      answer: true,
      explanation: 'E',
      sourceUrl: 'https://code.claude.com',
    })
    expect(client.rpc).toHaveBeenCalledWith('submit_answer', {
      p_round_id: 'r1',
      p_question_id: 'fun-001',
      p_answer: false,
    })
    const summary = await repo.finishRound('r1')
    expect(summary).toMatchObject({ roundId: 'r1', score: 0, finishedAt: '2026-12-17T00:00:00Z' })
    expect(summary.items[0]).toMatchObject({
      userAnswer: false,
      sourceUrl: 'https://code.claude.com',
    })
  })

  it('maps the leaderboard and publish results', async () => {
    const client = fakeClient({
      rpc: (fn) =>
        Promise.resolve(
          fn === 'get_leaderboard'
            ? {
                data: [{ position: 1, nickname: 'Ana', score: 9, achieved_at: 'T', is_me: true }],
                error: null,
              }
            : { data: { updated: true, best_score: 9 }, error: null },
        ),
    })
    const repo = createSupabaseRepository(client)
    expect(await repo.getLeaderboard('mixed', 5)).toEqual([
      { position: 1, nickname: 'Ana', score: 9, achievedAt: 'T', isMe: true },
    ])
    expect(client.rpc).toHaveBeenCalledWith('get_leaderboard', { p_mode: 'mixed', p_limit: 5 })
    expect(await repo.publishScore('r1', 'Ana')).toEqual({ updated: true, bestScore: 9 })
  })

  it('shows messages raised on purpose by the SQL functions', async () => {
    const client = fakeClient({
      rpc: () =>
        Promise.resolve({
          data: null,
          error: { code: 'P0001', message: 'Rodada não encontrada.' },
        }),
    })
    await expect(createSupabaseRepository(client).getRound('x')).rejects.toThrow(
      new QuizError('Rodada não encontrada.'),
    )
  })

  it('hides any other error behind a generic message', async () => {
    const client = fakeClient({
      rpc: () =>
        Promise.resolve({
          data: null,
          error: { code: '42501', message: 'permission denied for function get_round' },
        }),
    })
    const error = await createSupabaseRepository(client)
      .getRound('x')
      .catch((e: unknown) => e)
    expect(error).toBeInstanceOf(QuizError)
    expect((error as Error).message).toMatch(/servidor/)
  })
})

describe('SQL migration', () => {
  it('uses the same nickname blocklist as src/domain/nickname.ts', () => {
    const list = migration.match(/foreach v_word in array array\[([^\]]+)\]/)?.[1] ?? ''
    const words = [...list.matchAll(/'([^']+)'/g)].map((m) => m[1])
    expect(words).toEqual(BLOCKED_WORDS)
  })
})
