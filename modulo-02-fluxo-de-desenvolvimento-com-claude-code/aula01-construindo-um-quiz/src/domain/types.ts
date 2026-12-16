export const LEVELS = ['beginner', 'intermediate', 'advanced'] as const
export const MODES = [...LEVELS, 'mixed'] as const
export const TOPICS = ['fundamentals', 'daily-use', 'extensibility', 'automation'] as const

export type Level = (typeof LEVELS)[number]
export type Mode = (typeof MODES)[number]
export type Topic = (typeof TOPICS)[number]

/** A question as stored in data/questions.json. */
export interface Question {
  id: string
  level: Level
  topic: Topic
  statement: string
  answer: boolean
  explanation: string
  sourceUrl: string
  verifiedAt: string
}

/** What the client sees before answering: never the answer or the explanation. */
export interface PublicQuestion {
  id: string
  level: Level
  topic: Topic
  statement: string
}

export interface AnswerFeedback {
  correct: boolean
  answer: boolean
  explanation: string
  sourceUrl: string
}

export type RoundItem = PublicQuestion & AnswerFeedback & { userAnswer: boolean }

export interface RoundSummary {
  roundId: string
  mode: Mode
  score: number // 0–10
  finishedAt: string
  items: RoundItem[]
}

export interface HistoryItem {
  roundId: string
  mode: Mode
  score: number
  finishedAt: string
}

export interface LeaderboardEntry {
  position: number
  nickname: string
  score: number
  achievedAt: string
  isMe: boolean
}

export function isMode(value: string): value is Mode {
  return (MODES as readonly string[]).includes(value)
}
