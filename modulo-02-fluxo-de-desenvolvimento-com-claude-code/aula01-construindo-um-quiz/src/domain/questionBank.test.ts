// Validates data/questions.json against the PRD (12.2). Run alone with `npm run validate:questions`.
import { describe, expect, it } from 'vitest'
import bank from '../../data/questions.json'
import { questionBankSchema, TOPIC_ID_PREFIX } from './questionSchema'
import { LEVELS, TOPICS, type Level, type Question, type Topic } from './types'

/** Exact level × topic matrix (PRD 9.2). */
const EXPECTED: Record<Level, Record<Topic, number>> = {
  beginner: { fundamentals: 12, 'daily-use': 8, extensibility: 0, automation: 0 },
  intermediate: { fundamentals: 2, 'daily-use': 10, extensibility: 6, automation: 2 },
  advanced: { fundamentals: 0, 'daily-use': 2, extensibility: 10, automation: 8 },
}

const parsed = questionBankSchema.safeParse(bank)
const questions: Question[] = parsed.success ? parsed.data : []

describe('data/questions.json', () => {
  it('matches the question schema', () => {
    expect(parsed.error?.issues ?? []).toEqual([])
  })

  it('has exactly 60 questions', () => {
    expect(questions).toHaveLength(60)
  })

  it.each(LEVELS)('matches the level × topic matrix for %s', (level) => {
    const counts = Object.fromEntries(
      TOPICS.map((topic) => [
        topic,
        questions.filter((q) => q.level === level && q.topic === topic).length,
      ]),
    )
    expect(counts).toEqual(EXPECTED[level])
  })

  it.each(LEVELS)('has 40–60%% true statements in %s', (level) => {
    const ofLevel = questions.filter((q) => q.level === level)
    const trues = ofLevel.filter((q) => q.answer).length
    expect(trues).toBeGreaterThanOrEqual(ofLevel.length * 0.4)
    expect(trues).toBeLessThanOrEqual(ofLevel.length * 0.6)
  })

  it('has unique ids', () => {
    const ids = questions.map((q) => q.id)
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
  })

  it('has unique statements', () => {
    const key = (s: string) => s.trim().toLowerCase()
    const seen = questions.map((q) => key(q.statement))
    expect(seen.filter((s, i) => seen.indexOf(s) !== i)).toEqual([])
  })

  it('uses the id prefix of each topic', () => {
    const wrong = questions.filter((q) => !q.id.startsWith(`${TOPIC_ID_PREFIX[q.topic]}-`))
    expect(wrong.map((q) => q.id)).toEqual([])
  })

  it('has balanced backticks so inline code renders', () => {
    const odd = questions.filter((q) =>
      [q.statement, q.explanation].some((text) => (text.match(/`/g) ?? []).length % 2 !== 0),
    )
    expect(odd.map((q) => q.id)).toEqual([])
  })
})
