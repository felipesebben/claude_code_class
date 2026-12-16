import { LEVELS, TOPICS, type Level, type Question, type Topic } from '../domain/types'
import { TOPIC_ID_PREFIX } from '../domain/questionSchema'

/** 20 questions per level, alternating true/false, with backticks in some statements. */
export function makeQuestions(perLevel = 20): Question[] {
  let n = 0
  return LEVELS.flatMap((level: Level) =>
    Array.from({ length: perLevel }, (_, i) => {
      const topic: Topic = TOPICS[i % TOPICS.length]
      n++
      return {
        id: `${TOPIC_ID_PREFIX[topic]}-${String(n).padStart(3, '0')}`,
        level,
        topic,
        statement: `Afirmação ${n} sobre \`claude -p\` no nível ${level}.`,
        answer: n % 2 === 0,
        explanation: `Explicação da afirmação ${n}, com detalhes suficientes para o teste.`,
        sourceUrl: 'https://code.claude.com/docs/en/overview',
        verifiedAt: '2026-12-16',
      }
    }),
  )
}

/** Seeded RNG (mulberry32). */
export function seeded(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function counter(prefix = 'id') {
  let i = 0
  return () => `${prefix}-${++i}`
}

/** A clock that moves one minute forward on every call. */
export function ticking(start = Date.UTC(2026, 11, 16, 12)) {
  let t = start
  return () => new Date((t += 60_000))
}
