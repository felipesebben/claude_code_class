import { describe, expect, it } from 'vitest'
import { validateNickname } from './nickname'

describe('validateNickname', () => {
  it.each(['Ana', 'joão_dev', 'Zé-Ninguém', 'dev 42', 'abcdefghijklmnopqrst'])(
    'accepts %s',
    (nickname) => {
      expect(validateNickname(nickname)).toEqual({ ok: true, value: nickname })
    },
  )

  it('trims and collapses spaces before validating', () => {
    expect(validateNickname('  Maria   Clara  ')).toEqual({ ok: true, value: 'Maria Clara' })
  })

  it.each(['ab', '   ab   ', 'abcdefghijklmnopqrstu', ''])(
    'rejects the length of %j',
    (nickname) => {
      const result = validateNickname(nickname)
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.error).toMatch(/3 a 20/)
    },
  )

  it.each(['<script>', 'ana@x', 'a.b.c', 'emoji 🙂'])(
    'rejects the characters in %s',
    (nickname) => {
      const result = validateNickname(nickname)
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.error).toMatch(/letras, números/)
    },
  )

  it.each(['Admin', 'PoRRa', 'p_o_r_r_a', 'merdão', 'Anthropic Team'])('blocks %s', (nickname) => {
    const result = validateNickname(nickname)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/não é permitido/)
  })

  it('counts characters, not UTF-16 units', () => {
    expect(validateNickname('ááá').ok).toBe(true)
  })
})
