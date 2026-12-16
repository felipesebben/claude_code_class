import type {
  AnswerFeedback,
  HistoryItem,
  LeaderboardEntry,
  Mode,
  PublicQuestion,
  RoundSummary,
} from '../domain/types'

/** The only way the UI reads or writes data (PRD 11.3). */
export interface QuizRepository {
  startRound(mode: Mode): Promise<{ roundId: string; questions: PublicQuestion[] }>
  submitAnswer(roundId: string, questionId: string, answer: boolean): Promise<AnswerFeedback>
  finishRound(roundId: string): Promise<RoundSummary>
  getRound(roundId: string): Promise<RoundSummary>
  listHistory(limit?: number): Promise<HistoryItem[]>
  publishScore(roundId: string, nickname: string): Promise<{ updated: boolean; bestScore: number }>
  getLeaderboard(mode: Mode, limit?: number): Promise<LeaderboardEntry[]>
}

/** An error whose message is safe and meant to be shown to the person (PT-BR). */
export class QuizError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'QuizError'
  }
}
