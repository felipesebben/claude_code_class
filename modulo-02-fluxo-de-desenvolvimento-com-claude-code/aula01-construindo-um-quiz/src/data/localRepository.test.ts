import { beforeEach, describe, expect, it } from 'vitest'
import { makeQuestions, counter, seeded, ticking } from '../test/fixtures'
import { createLocalRepository, memoryStorage, type KeyValueStorage } from './localRepository'
import type { QuizRepository } from './QuizRepository'

const questions = makeQuestions()
const answerOf = (id: string) => questions.find((q) => q.id === id)!.answer

let storage: KeyValueStorage
let repo: QuizRepository

function build(s = storage) {
  return createLocalRepository({
    questions,
    storage: s,
    rng: seeded(1),
    now: ticking(),
    newId: counter('round'),
  })
}

/** Plays a full round, answering correctly `correct` times. */
async function play(r: QuizRepository, mode: 'beginner' | 'mixed' = 'beginner', correct = 10) {
  const { roundId, questions: qs } = await r.startRound(mode)
  for (const [i, q] of qs.entries()) {
    const right = answerOf(q.id)
    await r.submitAnswer(roundId, q.id, i < correct ? right : !right)
  }
  return r.finishRound(roundId)
}

beforeEach(() => {
  storage = memoryStorage()
  repo = build()
})

describe('localRepository', () => {
  it('starts a round without leaking answers or explanations', async () => {
    const { questions: qs } = await repo.startRound('mixed')
    expect(qs).toHaveLength(10)
    for (const q of qs) expect(Object.keys(q).sort()).toEqual(['id', 'level', 'statement', 'topic'])
  })

  it('plays a full round and scores it', async () => {
    const summary = await play(repo, 'beginner', 7)
    expect(summary.score).toBe(7)
    expect(summary.items).toHaveLength(10)
    expect(summary.items.filter((i) => !i.correct)).toHaveLength(3)
    expect(await repo.getRound(summary.roundId)).toEqual(summary)
  })

  it('returns the first feedback when an answer is repeated, without changing it', async () => {
    const { roundId, questions: qs } = await repo.startRound('beginner')
    const q = qs[0]
    const first = await repo.submitAnswer(roundId, q.id, true)
    const again = await repo.submitAnswer(roundId, q.id, false)
    expect(again).toEqual(first)
    expect(first.correct).toBe(answerOf(q.id) === true)
  })

  it('rejects a question that is not in the round', async () => {
    const { roundId, questions: qs } = await repo.startRound('beginner')
    const outside = questions.find((q) => !qs.some((p) => p.id === q.id))!
    await expect(repo.submitAnswer(roundId, outside.id, true)).rejects.toThrow(/não faz parte/)
  })

  it('refuses to finish a round with missing answers', async () => {
    const { roundId, questions: qs } = await repo.startRound('beginner')
    await repo.submitAnswer(roundId, qs[0].id, true)
    await expect(repo.finishRound(roundId)).rejects.toThrow(/Responda todas/)
  })

  it('finishing twice is idempotent', async () => {
    const summary = await play(repo)
    expect(await repo.finishRound(summary.roundId)).toEqual(summary)
  })

  it('fails clearly when a mode cannot be filled', async () => {
    const few = createLocalRepository({ questions: makeQuestions(5), storage: memoryStorage() })
    await expect(few.startRound('beginner')).rejects.toThrow(/perguntas suficientes/)
  })

  it('keeps history in storage, newest first, finished rounds only', async () => {
    const a = await play(repo, 'beginner', 4)
    await repo.startRound('mixed') // unfinished
    const b = await play(repo, 'mixed', 9)
    const history = await build().listHistory()
    expect(history.map((h) => [h.roundId, h.mode, h.score])).toEqual([
      [b.roundId, 'mixed', 9],
      [a.roundId, 'beginner', 4],
    ])
  })

  it('avoids the previous round questions in the same mode', async () => {
    const first = await repo.startRound('beginner')
    const second = await repo.startRound('beginner')
    const firstIds = new Set(first.questions.map((q) => q.id))
    expect(second.questions.some((q) => firstIds.has(q.id))).toBe(false)
  })

  it('publishes the best score once per mode and only replaces it with a higher one', async () => {
    const seven = await play(repo, 'beginner', 7)
    expect(await repo.publishScore(seven.roundId, 'Ana')).toEqual({ updated: true, bestScore: 7 })

    const five = await play(repo, 'beginner', 5)
    expect(await repo.publishScore(five.roundId, 'Ana')).toEqual({ updated: false, bestScore: 7 })

    const nine = await play(repo, 'beginner', 9)
    expect(await repo.publishScore(nine.roundId, 'Ana B')).toEqual({ updated: true, bestScore: 9 })

    const board = await build().getLeaderboard('beginner')
    expect(board).toEqual([
      { position: 1, nickname: 'Ana B', score: 9, achievedAt: nine.finishedAt, isMe: true },
    ])
    expect(await repo.getLeaderboard('mixed')).toEqual([])
  })

  it('validates the nickname and requires a finished round to publish', async () => {
    const summary = await play(repo)
    await expect(repo.publishScore(summary.roundId, 'x')).rejects.toThrow(/3 a 20/)
    const { roundId } = await repo.startRound('beginner')
    await expect(repo.publishScore(roundId, 'Ana')).rejects.toThrow(/finalizada/)
  })

  it('recovers from corrupted storage', async () => {
    storage.setItem('quiz:local:v1', '{not json')
    expect(await build().listHistory()).toEqual([])
  })
})
