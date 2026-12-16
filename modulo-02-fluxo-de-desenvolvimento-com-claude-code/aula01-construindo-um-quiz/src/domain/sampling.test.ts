import { describe, expect, it } from 'vitest'
import {
  InsufficientQuestionsError,
  ROUND_SIZE,
  sampleRound,
  shuffle,
  type Sampleable,
} from './sampling'
import { LEVELS, type Level } from './types'

/** Deterministic RNG (mulberry32) so failures are reproducible. */
function seeded(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pool(perLevel = 20): Sampleable[] {
  return LEVELS.flatMap((level) =>
    Array.from({ length: perLevel }, (_, i) => ({ id: `${level}-${i}`, level })),
  )
}

const countBy = (items: Sampleable[], level: Level) => items.filter((q) => q.level === level).length

describe('sampleRound', () => {
  it.each(LEVELS)('draws 10 distinct %s questions', (level) => {
    const round = sampleRound(pool(), level, seeded(1))
    expect(round).toHaveLength(ROUND_SIZE)
    expect(new Set(round.map((q) => q.id)).size).toBe(ROUND_SIZE)
    expect(round.every((q) => q.level === level)).toBe(true)
  })

  it('draws 3/4/3 in mixed mode', () => {
    for (let seed = 0; seed < 20; seed++) {
      const round = sampleRound(pool(), 'mixed', seeded(seed))
      expect(round).toHaveLength(ROUND_SIZE)
      expect(new Set(round.map((q) => q.id)).size).toBe(ROUND_SIZE)
      expect(countBy(round, 'beginner')).toBe(3)
      expect(countBy(round, 'intermediate')).toBe(4)
      expect(countBy(round, 'advanced')).toBe(3)
    }
  })

  it('never picks inactive questions', () => {
    const questions = pool().map((q, i) => ({ ...q, active: i % 2 === 0 }))
    const round = sampleRound(questions, 'beginner', seeded(3))
    expect(round.every((q) => q.active)).toBe(true)
  })

  it('is deterministic for the same seed and varies across seeds', () => {
    const ids = (seed: number) => sampleRound(pool(), 'mixed', seeded(seed)).map((q) => q.id)
    expect(ids(42)).toEqual(ids(42))
    expect(ids(42)).not.toEqual(ids(43))
  })

  it('throws instead of returning a short round', () => {
    const questions = pool().map((q) => ({ ...q, active: !q.id.startsWith('advanced-1') }))
    // advanced-1 and advanced-10..19 are inactive: 9 advanced left
    expect(() => sampleRound(questions, 'advanced', seeded(1))).toThrow(InsufficientQuestionsError)
    // mixed only needs 3 advanced, so it still works
    expect(sampleRound(questions, 'mixed', seeded(1))).toHaveLength(ROUND_SIZE)
  })

  it('prefers questions not seen in the previous round', () => {
    const first = sampleRound(pool(), 'beginner', seeded(5))
    const avoid = new Set(first.map((q) => q.id))
    const second = sampleRound(pool(), 'beginner', seeded(6), avoid)
    expect(second.some((q) => avoid.has(q.id))).toBe(false)
  })

  it('falls back to seen questions when there are not enough fresh ones', () => {
    const avoid = new Set(
      pool()
        .filter((q) => q.level === 'beginner')
        .slice(0, 15)
        .map((q) => q.id),
    )
    const round = sampleRound(pool(), 'beginner', seeded(7), avoid)
    expect(round).toHaveLength(ROUND_SIZE)
    expect(round.filter((q) => !avoid.has(q.id))).toHaveLength(5)
  })
})

describe('shuffle', () => {
  it('returns a permutation without mutating the input', () => {
    const input = [1, 2, 3, 4, 5]
    const out = shuffle(input, seeded(9))
    expect(input).toEqual([1, 2, 3, 4, 5])
    expect([...out].sort()).toEqual(input)
  })
})
