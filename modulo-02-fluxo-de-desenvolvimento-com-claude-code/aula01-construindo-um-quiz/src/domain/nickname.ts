export const NICKNAME_MIN = 3
export const NICKNAME_MAX = 20

// Letters (accents included), digits, space, underscore and hyphen (PRD 7.2).
const ALLOWED = /^[\p{L}\p{N} _-]+$/u

/**
 * A short, own blocklist (PRD 16, item 3). Matched against the nickname lowercased,
 * without accents and with separators removed, so "p.u.t.a" style tricks still match.
 * Kept to unambiguous words to avoid blocking innocent names.
 */
export const BLOCKED_WORDS = [
  'admin',
  'anthropic',
  'buceta',
  'caralho',
  'fuck',
  'merda',
  'moderador',
  'nazi',
  'porra',
  'puta',
  'shit',
  'viado',
]

export type NicknameResult = { ok: true; value: string } | { ok: false; error: string }

export function normalizeNickname(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ')
}

function blocklistKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

export function validateNickname(raw: string): NicknameResult {
  const value = normalizeNickname(raw)
  const length = [...value].length
  if (length < NICKNAME_MIN || length > NICKNAME_MAX) {
    return {
      ok: false,
      error: `O apelido precisa ter de ${NICKNAME_MIN} a ${NICKNAME_MAX} caracteres.`,
    }
  }
  if (!ALLOWED.test(value)) {
    return {
      ok: false,
      error: 'Use só letras, números, espaço, _ e -.',
    }
  }
  const key = blocklistKey(value)
  if (BLOCKED_WORDS.some((word) => key.includes(word))) {
    return { ok: false, error: 'Esse apelido não é permitido. Escolha outro.' }
  }
  return { ok: true, value }
}
