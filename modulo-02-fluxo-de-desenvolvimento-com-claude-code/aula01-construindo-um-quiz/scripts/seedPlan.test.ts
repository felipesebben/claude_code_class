import { describe, expect, it } from 'vitest'
import type { Question } from '../src/domain/types'
import { planSeed, toRow } from './seedPlan'

function question(id: string, overrides: Partial<Question> = {}): Question {
  return {
    id,
    level: 'beginner',
    topic: 'fundamentals',
    statement: `Afirmação de teste número ${id}.`,
    answer: true,
    explanation: 'Explicação de teste longa o bastante para passar na validação.',
    sourceUrl: 'https://code.claude.com/docs/en/overview',
    verifiedAt: '2026-12-16',
    ...overrides,
  }
}

describe('planSeed', () => {
  it('inserts everything into an empty database', () => {
    const plan = planSeed([question('fun-001'), question('fun-002')], [])
    expect(plan.inserts.map((r) => r.id)).toEqual(['fun-001', 'fun-002'])
    expect(plan.updates).toEqual([])
    expect(plan.deactivate).toEqual([])
    expect(plan.unchanged).toBe(0)
  })

  it('maps camelCase fields to the table columns and marks rows active', () => {
    expect(toRow(question('fun-001'))).toMatchObject({
      source_url: 'https://code.claude.com/docs/en/overview',
      verified_at: '2026-12-16',
      active: true,
    })
  })

  it('leaves identical rows alone and updates changed ones', () => {
    const existing = [toRow(question('fun-001')), toRow(question('fun-002'))]
    const plan = planSeed([question('fun-001'), question('fun-002', { answer: false })], existing)
    expect(plan.unchanged).toBe(1)
    expect(plan.updates.map((r) => r.id)).toEqual(['fun-002'])
    expect(plan.inserts).toEqual([])
  })

  it('deactivates active questions that left the JSON, without deleting', () => {
    const existing = [toRow(question('fun-001')), toRow(question('fun-002'))]
    const plan = planSeed([question('fun-001')], existing)
    expect(plan.deactivate).toEqual(['fun-002'])
  })

  it('does not deactivate twice, and reactivates a question that came back', () => {
    const gone = { ...toRow(question('fun-002')), active: false }
    expect(planSeed([question('fun-001')], [gone]).deactivate).toEqual([])
    expect(planSeed([question('fun-002')], [gone]).updates.map((r) => r.id)).toEqual(['fun-002'])
  })

  it('rejects duplicate ids', () => {
    expect(() => planSeed([question('fun-001'), question('fun-001')], [])).toThrow(/duplicado/)
  })
})
