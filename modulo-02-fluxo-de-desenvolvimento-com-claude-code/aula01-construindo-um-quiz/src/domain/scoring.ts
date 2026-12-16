import { TOPICS, type Mode, type RoundItem, type Topic } from './types'

export interface TopicScore {
  topic: Topic
  correct: number
  total: number
}

export function computeScore(items: readonly Pick<RoundItem, 'correct'>[]): number {
  return items.filter((item) => item.correct).length
}

/** Correct/total per topic, only for topics present in the round, in the fixed topic order. */
export function scoreByTopic(items: readonly Pick<RoundItem, 'topic' | 'correct'>[]): TopicScore[] {
  return TOPICS.map((topic) => {
    const ofTopic = items.filter((item) => item.topic === topic)
    return { topic, correct: computeScore(ofTopic), total: ofTopic.length }
  }).filter((row) => row.total > 0)
}

export function mistakes<T extends Pick<RoundItem, 'correct'>>(items: readonly T[]): T[] {
  return items.filter((item) => !item.correct)
}

/** Message for the score band (PRD 7.2). */
export function scoreMessage(score: number): string {
  if (score >= 10) return 'Gabaritou!'
  if (score >= 8) return 'Excelente! Que tal tentar o próximo nível?'
  if (score >= 5) return 'Mandou bem! Revise os erros para fechar as lacunas.'
  return 'Bom começo! Os temas abaixo mostram onde estudar.'
}

const NEXT_LEVEL: Partial<Record<Mode, Mode>> = {
  beginner: 'intermediate',
  intermediate: 'advanced',
}

/** Next level to suggest after a score ≥ 8 in Iniciante or Intermediário (RF-15). */
export function suggestedNextMode(mode: Mode, score: number): Mode | null {
  return score >= 8 ? (NEXT_LEVEL[mode] ?? null) : null
}
