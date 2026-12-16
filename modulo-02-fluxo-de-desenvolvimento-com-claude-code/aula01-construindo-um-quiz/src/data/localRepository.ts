import { computeScore } from '../domain/scoring'
import { InsufficientQuestionsError, sampleRound, type Rng } from '../domain/sampling'
import { validateNickname } from '../domain/nickname'
import type { HistoryItem, Mode, Question, RoundSummary } from '../domain/types'
import { QuizError, type QuizRepository } from './QuizRepository'

/**
 * Local implementation (PRD RF-12): questions from the bundled JSON, rounds, history and
 * leaderboard in localStorage. Used in development and by the E2E tests. It mirrors the
 * server rules of PRD 11.5 so both implementations behave the same for the UI.
 */

export const STORAGE_KEY = 'quiz:local:v1'

interface StoredRound {
  id: string
  mode: Mode
  questionIds: string[]
  answers: Record<string, boolean>
  startedAt: string
  finishedAt?: string
  score?: number
}

interface StoredEntry {
  mode: Mode
  nickname: string
  bestScore: number
  roundId: string
  achievedAt: string
}

interface StoredState {
  rounds: Record<string, StoredRound>
  leaderboard: StoredEntry[]
}

export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>

export interface LocalRepositoryOptions {
  questions: readonly Question[]
  storage?: KeyValueStorage
  rng?: Rng
  now?: () => Date
  newId?: () => string
}

export function memoryStorage(): KeyValueStorage {
  const data = new Map<string, string>()
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  }
}

export function createLocalRepository({
  questions,
  storage = globalThis.localStorage,
  rng = Math.random,
  now = () => new Date(),
  newId = () => crypto.randomUUID(),
}: LocalRepositoryOptions): QuizRepository {
  const byId = new Map(questions.map((q) => [q.id, q]))

  function load(): StoredState {
    try {
      const raw = storage.getItem(STORAGE_KEY)
      if (raw) return JSON.parse(raw) as StoredState
    } catch {
      // Corrupted storage: start over rather than break the app.
    }
    return { rounds: {}, leaderboard: [] }
  }

  function save(state: StoredState) {
    storage.setItem(STORAGE_KEY, JSON.stringify(state))
  }

  function question(id: string): Question {
    const q = byId.get(id)
    if (!q) throw new QuizError('Esta pergunta não está mais disponível.')
    return q
  }

  function findRound(state: StoredState, roundId: string): StoredRound {
    const round = state.rounds[roundId]
    if (!round) throw new QuizError('Rodada não encontrada.')
    return round
  }

  function feedback(q: Question, userAnswer: boolean) {
    return {
      correct: q.answer === userAnswer,
      answer: q.answer,
      explanation: q.explanation,
      sourceUrl: q.sourceUrl,
    }
  }

  function summary(round: StoredRound): RoundSummary {
    if (!round.finishedAt || round.score === undefined) {
      throw new QuizError('Esta rodada ainda não foi finalizada.')
    }
    return {
      roundId: round.id,
      mode: round.mode,
      score: round.score,
      finishedAt: round.finishedAt,
      items: round.questionIds.map((id) => {
        const q = question(id)
        const userAnswer = round.answers[id]
        return {
          id: q.id,
          level: q.level,
          topic: q.topic,
          statement: q.statement,
          userAnswer,
          ...feedback(q, userAnswer),
        }
      }),
    }
  }

  function lastRoundIds(state: StoredState, mode: Mode): Set<string> {
    const last = Object.values(state.rounds)
      .filter((r) => r.mode === mode)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0]
    return new Set(last?.questionIds ?? [])
  }

  return {
    async startRound(mode) {
      const state = load()
      let picked: Question[]
      try {
        picked = sampleRound(questions, mode, rng, lastRoundIds(state, mode))
      } catch (error) {
        if (error instanceof InsufficientQuestionsError) {
          throw new QuizError('Não há perguntas suficientes para este modo agora.')
        }
        throw error
      }
      const round: StoredRound = {
        id: newId(),
        mode,
        questionIds: picked.map((q) => q.id),
        answers: {},
        startedAt: now().toISOString(),
      }
      state.rounds[round.id] = round
      save(state)
      return {
        roundId: round.id,
        questions: picked.map(({ id, level, topic, statement }) => ({
          id,
          level,
          topic,
          statement,
        })),
      }
    },

    async submitAnswer(roundId, questionId, answer) {
      const state = load()
      const round = findRound(state, roundId)
      if (!round.questionIds.includes(questionId)) {
        throw new QuizError('Esta pergunta não faz parte da rodada.')
      }
      const q = question(questionId)
      // Idempotent (PRD 11.5): a repeated call returns the first answer's feedback.
      if (questionId in round.answers) return feedback(q, round.answers[questionId])
      if (round.finishedAt) throw new QuizError('Esta rodada já foi finalizada.')
      round.answers[questionId] = answer
      save(state)
      return feedback(q, answer)
    },

    async finishRound(roundId) {
      const state = load()
      const round = findRound(state, roundId)
      if (!round.finishedAt) {
        const missing = round.questionIds.filter((id) => !(id in round.answers))
        if (missing.length > 0)
          throw new QuizError('Responda todas as perguntas antes de finalizar.')
        round.score = computeScore(
          round.questionIds.map((id) => ({ correct: question(id).answer === round.answers[id] })),
        )
        round.finishedAt = now().toISOString()
        save(state)
      }
      return summary(round)
    },

    async getRound(roundId) {
      return summary(findRound(load(), roundId))
    },

    async listHistory(limit = 20) {
      return Object.values(load().rounds)
        .filter((r): r is StoredRound & { finishedAt: string; score: number } =>
          Boolean(r.finishedAt && r.score !== undefined),
        )
        .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))
        .slice(0, limit)
        .map<HistoryItem>((r) => ({
          roundId: r.id,
          mode: r.mode,
          score: r.score,
          finishedAt: r.finishedAt,
        }))
    },

    async publishScore(roundId, nickname) {
      const result = validateNickname(nickname)
      if (!result.ok) throw new QuizError(result.error)
      const state = load()
      const round = findRound(state, roundId)
      if (!round.finishedAt || round.score === undefined) {
        throw new QuizError('Só dá para publicar uma rodada finalizada.')
      }
      const current = state.leaderboard.find((e) => e.mode === round.mode)
      if (current && current.bestScore >= round.score) {
        return { updated: false, bestScore: current.bestScore }
      }
      const entry: StoredEntry = {
        mode: round.mode,
        nickname: result.value,
        bestScore: round.score,
        roundId: round.id,
        achievedAt: round.finishedAt,
      }
      state.leaderboard = [...state.leaderboard.filter((e) => e.mode !== round.mode), entry]
      save(state)
      return { updated: true, bestScore: entry.bestScore }
    },

    async getLeaderboard(mode, limit = 20) {
      // In local mode the only player is this browser, so every entry is "me".
      return load()
        .leaderboard.filter((e) => e.mode === mode)
        .sort((a, b) => b.bestScore - a.bestScore || a.achievedAt.localeCompare(b.achievedAt))
        .slice(0, limit)
        .map((e, i) => ({
          position: i + 1,
          nickname: e.nickname,
          score: e.bestScore,
          achievedAt: e.achievedAt,
          isMe: true,
        }))
    },
  }
}
