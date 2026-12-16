import type { Level, Mode } from './types'

export const ROUND_SIZE = 10

/** How many questions of each level a round of each mode draws (PRD 7.3). */
export const MODE_DISTRIBUTION: Record<Mode, Partial<Record<Level, number>>> = {
  beginner: { beginner: 10 },
  intermediate: { intermediate: 10 },
  advanced: { advanced: 10 },
  mixed: { beginner: 3, intermediate: 4, advanced: 3 },
}

export interface Sampleable {
  id: string
  level: Level
  active?: boolean
}

export type Rng = () => number

export class InsufficientQuestionsError extends Error {
  readonly level: Level
  readonly needed: number
  readonly available: number

  constructor(level: Level, needed: number, available: number) {
    super(`Perguntas insuficientes no nível ${level}: precisa de ${needed}, há ${available}`)
    this.name = 'InsufficientQuestionsError'
    this.level = level
    this.needed = needed
    this.available = available
  }
}

/** Fisher–Yates shuffle into a new array. */
export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * Draws a round for a mode: active questions only, no duplicates, in random order.
 * Questions in `avoidIds` (e.g. the last round of this mode) are used only when there
 * aren't enough others (PRD RF-16). Throws InsufficientQuestionsError instead of
 * returning a short round.
 */
export function sampleRound<T extends Sampleable>(
  pool: readonly T[],
  mode: Mode,
  rng: Rng = Math.random,
  avoidIds: ReadonlySet<string> = new Set(),
): T[] {
  const active = dedupeById(pool.filter((q) => q.active !== false))
  const picked: T[] = []

  for (const [level, needed] of Object.entries(MODE_DISTRIBUTION[mode]) as [Level, number][]) {
    const candidates = active.filter((q) => q.level === level)
    if (candidates.length < needed) {
      throw new InsufficientQuestionsError(level, needed, candidates.length)
    }
    const fresh = shuffle(
      candidates.filter((q) => !avoidIds.has(q.id)),
      rng,
    )
    const seen = shuffle(
      candidates.filter((q) => avoidIds.has(q.id)),
      rng,
    )
    picked.push(...[...fresh, ...seen].slice(0, needed))
  }

  return shuffle(picked, rng)
}

function dedupeById<T extends Sampleable>(items: readonly T[]): T[] {
  const byId = new Map<string, T>()
  for (const item of items) if (!byId.has(item.id)) byId.set(item.id, item)
  return [...byId.values()]
}
