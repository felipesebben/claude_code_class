import type { Question } from '../src/domain/types'

/** A row of public.questions, as the seed reads and writes it. */
export interface QuestionRow {
  id: string
  level: Question['level']
  topic: Question['topic']
  statement: string
  answer: boolean
  explanation: string
  source_url: string
  verified_at: string
  active: boolean
}

export interface SeedPlan {
  inserts: QuestionRow[]
  updates: QuestionRow[]
  deactivate: string[]
  unchanged: number
}

export function toRow(q: Question): QuestionRow {
  return {
    id: q.id,
    level: q.level,
    topic: q.topic,
    statement: q.statement,
    answer: q.answer,
    explanation: q.explanation,
    source_url: q.sourceUrl,
    verified_at: q.verifiedAt,
    active: true,
  }
}

const FIELDS = [
  'level',
  'topic',
  'statement',
  'answer',
  'explanation',
  'source_url',
  'verified_at',
  'active',
] as const satisfies readonly (keyof QuestionRow)[]

/**
 * What the seed must do so the database matches the JSON (PRD 11.7): insert new
 * questions, update changed ones (a question that left the JSON and came back is
 * reactivated), and deactivate active ones that left the JSON. Never deletes.
 */
export function planSeed(
  questions: readonly Question[],
  existing: readonly QuestionRow[],
): SeedPlan {
  const seen = new Set<string>()
  for (const q of questions) {
    if (seen.has(q.id)) throw new Error(`id duplicado no JSON: ${q.id}`)
    seen.add(q.id)
  }

  const byId = new Map(existing.map((row) => [row.id, row]))
  const plan: SeedPlan = { inserts: [], updates: [], deactivate: [], unchanged: 0 }

  for (const q of questions) {
    const row = toRow(q)
    const current = byId.get(q.id)
    if (!current) plan.inserts.push(row)
    else if (FIELDS.some((field) => current[field] !== row[field])) plan.updates.push(row)
    else plan.unchanged++
  }

  for (const row of existing) {
    if (row.active && !seen.has(row.id)) plan.deactivate.push(row.id)
  }

  return plan
}
