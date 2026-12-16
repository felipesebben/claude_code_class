import { describe, expect, it } from 'vitest'
import { questionSchema, todayIso } from './questionSchema'

const valid = {
  id: 'fun-001',
  level: 'beginner',
  topic: 'fundamentals',
  statement: 'Claude Code pode ler arquivos e executar comandos no seu projeto.',
  answer: true,
  explanation:
    'Ele age no projeto: lê e edita arquivos e roda comandos, pedindo permissão quando precisa.',
  sourceUrl: 'https://code.claude.com/docs/en/overview',
  verifiedAt: '2026-12-01',
}

describe('questionSchema', () => {
  it('accepts a valid question', () => {
    expect(questionSchema.safeParse(valid).success).toBe(true)
  })

  it.each([
    ['an id with the wrong format', { id: 'fun-1' }],
    ['an id prefix that does not match the topic', { id: 'day-001' }],
    ['an unknown level', { level: 'expert' }],
    ['a short statement', { statement: 'Curta demais.' }],
    ['a short explanation', { explanation: 'Curta.' }],
    ['a non-official domain', { sourceUrl: 'https://example.com/docs' }],
    ['plain http', { sourceUrl: 'http://code.claude.com/docs/en/overview' }],
    ['a look-alike domain', { sourceUrl: 'https://code.claude.com.evil.io/docs' }],
    ['an impossible date', { verifiedAt: '2026-02-30' }],
    ['a future date', { verifiedAt: '2999-01-01' }],
    ['a string answer', { answer: 'true' }],
    ['an extra field', { active: true }],
  ])('rejects %s', (_label, patch) => {
    expect(questionSchema.safeParse({ ...valid, ...patch }).success).toBe(false)
  })
})

describe('todayIso', () => {
  it('formats the local date', () => {
    expect(todayIso(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})
