import type {
  AnswerFeedback,
  HistoryItem,
  LeaderboardEntry,
  Level,
  Mode,
  PublicQuestion,
  RoundSummary,
  Topic,
} from '../domain/types'
import { QuizError, type QuizRepository } from './QuizRepository'

/**
 * Supabase implementation (PRD 11.3, 11.5): every call goes through an RPC function;
 * the browser never touches a table. Makes sure there is an anonymous session before
 * the first call (PRD 11.6).
 */

/** The part of SupabaseClient this repository uses, so tests can pass a fake. */
export interface SupabaseLike {
  auth: {
    getSession(): Promise<{ data: { session: unknown }; error: unknown }>
    signInAnonymously(): Promise<{ error: unknown }>
  }
  rpc(
    fn: string,
    args?: Record<string, unknown>,
  ): PromiseLike<{ data: unknown; error: RpcError | null }>
}

interface RpcError {
  code?: string
  message: string
}

/** Errors the SQL functions raise on purpose (PL/pgSQL `raise exception`) carry a PT-BR message. */
const USER_FACING_CODE = 'P0001'

const SESSION_ERROR = 'Não foi possível iniciar sua sessão. Verifique sua conexão e tente de novo.'
const SERVER_ERROR = 'Não foi possível falar com o servidor. Verifique sua conexão e tente de novo.'

interface FeedbackRow {
  correct: boolean
  answer: boolean
  explanation: string
  source_url: string
}

interface QuestionRow {
  id: string
  level: Level
  topic: Topic
  statement: string
}

interface SummaryRow {
  round_id: string
  mode: Mode
  score: number
  finished_at: string
  items: Array<QuestionRow & FeedbackRow & { user_answer: boolean }>
}

interface HistoryRow {
  round_id: string
  mode: Mode
  score: number
  finished_at: string
}

interface LeaderboardRow {
  position: number
  nickname: string
  score: number
  achieved_at: string
  is_me: boolean
}

function toFeedback(row: FeedbackRow): AnswerFeedback {
  return {
    correct: row.correct,
    answer: row.answer,
    explanation: row.explanation,
    sourceUrl: row.source_url,
  }
}

function toQuestion({ id, level, topic, statement }: QuestionRow): PublicQuestion {
  return { id, level, topic, statement }
}

function toSummary(row: SummaryRow): RoundSummary {
  return {
    roundId: row.round_id,
    mode: row.mode,
    score: row.score,
    finishedAt: row.finished_at,
    items: row.items.map((item) => ({
      ...toQuestion(item),
      ...toFeedback(item),
      userAnswer: item.user_answer,
    })),
  }
}

export function createSupabaseRepository(client: SupabaseLike): QuizRepository {
  let session: Promise<void> | null = null

  function ensureSession(): Promise<void> {
    session ??= (async () => {
      const { data, error } = await client.auth.getSession()
      if (error) throw new QuizError(SESSION_ERROR)
      if (data.session) return
      const signIn = await client.auth.signInAnonymously()
      if (signIn.error) throw new QuizError(SESSION_ERROR)
    })().catch((error: unknown) => {
      session = null // let the next call try again
      throw error instanceof QuizError ? error : new QuizError(SESSION_ERROR)
    })
    return session
  }

  async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
    await ensureSession()
    let result: { data: unknown; error: RpcError | null }
    try {
      result = await client.rpc(fn, args)
    } catch {
      throw new QuizError(SERVER_ERROR)
    }
    if (result.error) {
      throw new QuizError(
        result.error.code === USER_FACING_CODE ? result.error.message : SERVER_ERROR,
      )
    }
    return result.data as T
  }

  return {
    async startRound(mode) {
      const data = await rpc<{ round_id: string; questions: QuestionRow[] }>('start_round', {
        p_mode: mode,
      })
      return { roundId: data.round_id, questions: data.questions.map(toQuestion) }
    },

    async submitAnswer(roundId, questionId, answer) {
      return toFeedback(
        await rpc<FeedbackRow>('submit_answer', {
          p_round_id: roundId,
          p_question_id: questionId,
          p_answer: answer,
        }),
      )
    },

    async finishRound(roundId) {
      return toSummary(await rpc<SummaryRow>('finish_round', { p_round_id: roundId }))
    },

    async getRound(roundId) {
      return toSummary(await rpc<SummaryRow>('get_round', { p_round_id: roundId }))
    },

    async listHistory(limit = 20) {
      const rows = await rpc<HistoryRow[]>('get_history', { p_limit: limit })
      return rows.map<HistoryItem>((row) => ({
        roundId: row.round_id,
        mode: row.mode,
        score: row.score,
        finishedAt: row.finished_at,
      }))
    },

    async publishScore(roundId, nickname) {
      const data = await rpc<{ updated: boolean; best_score: number }>('publish_score', {
        p_round_id: roundId,
        p_nickname: nickname,
      })
      return { updated: data.updated, bestScore: data.best_score }
    },

    async getLeaderboard(mode, limit = 20) {
      const rows = await rpc<LeaderboardRow[]>('get_leaderboard', { p_mode: mode, p_limit: limit })
      return rows.map<LeaderboardEntry>((row) => ({
        position: row.position,
        nickname: row.nickname,
        score: row.score,
        achievedAt: row.achieved_at,
        isMe: row.is_me,
      }))
    },
  }
}
