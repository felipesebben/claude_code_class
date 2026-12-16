import { describe, expect, it } from 'vitest'
import { computeScore, mistakes, scoreByTopic, scoreMessage, suggestedNextMode } from './scoring'
import type { RoundItem, Topic } from './types'

function item(id: string, topic: Topic, correct: boolean): RoundItem {
  return {
    id,
    level: 'beginner',
    topic,
    statement: `Afirmação ${id}`,
    correct,
    answer: true,
    userAnswer: correct,
    explanation: 'Explicação.',
    sourceUrl: 'https://code.claude.com/docs/en/overview',
  }
}

const round: RoundItem[] = [
  item('a', 'fundamentals', true),
  item('b', 'fundamentals', false),
  item('c', 'daily-use', true),
  item('d', 'automation', false),
  item('e', 'daily-use', true),
]

describe('scoring', () => {
  it('counts correct answers', () => {
    expect(computeScore(round)).toBe(3)
    expect(computeScore([])).toBe(0)
  })

  it('scores by topic, only for topics present, in a fixed order', () => {
    expect(scoreByTopic(round)).toEqual([
      { topic: 'fundamentals', correct: 1, total: 2 },
      { topic: 'daily-use', correct: 2, total: 2 },
      { topic: 'automation', correct: 0, total: 1 },
    ])
  })

  it('lists only the wrong answers, in round order', () => {
    expect(mistakes(round).map((q) => q.id)).toEqual(['b', 'd'])
  })

  it.each([
    [0, 'Bom começo!'],
    [4, 'Bom começo!'],
    [5, 'Mandou bem!'],
    [7, 'Mandou bem!'],
    [8, 'Excelente!'],
    [9, 'Excelente!'],
    [10, 'Gabaritou!'],
  ])('score %i gets the right band message', (score, start) => {
    expect(scoreMessage(score).startsWith(start)).toBe(true)
  })

  it('suggests the next level only for ≥ 8 in Iniciante/Intermediário', () => {
    expect(suggestedNextMode('beginner', 8)).toBe('intermediate')
    expect(suggestedNextMode('intermediate', 10)).toBe('advanced')
    expect(suggestedNextMode('beginner', 7)).toBeNull()
    expect(suggestedNextMode('advanced', 10)).toBeNull()
    expect(suggestedNextMode('mixed', 10)).toBeNull()
  })
})
