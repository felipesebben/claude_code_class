import { z } from 'zod'
import { LEVELS, TOPICS, type Topic } from './types'

/** Official domains a sourceUrl may point to (PRD 9.4, item 7). */
export const ALLOWED_SOURCE_HOSTS = [
  'code.claude.com',
  'docs.claude.com',
  'docs.anthropic.com',
  'support.claude.com',
  'www.anthropic.com',
  'modelcontextprotocol.io',
] as const

/** id prefix for each topic (PRD 9.1). */
export const TOPIC_ID_PREFIX: Record<Topic, string> = {
  fundamentals: 'fun',
  'daily-use': 'day',
  extensibility: 'ext',
  automation: 'aut',
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** Today as YYYY-MM-DD in local time, so a date verified "today" never counts as future. */
export function todayIso(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

function isRealDate(value: string): boolean {
  const [y, m, d] = value.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
}

export const questionSchema = z
  .object({
    id: z.string().regex(/^(fun|day|ext|aut)-\d{3}$/, 'id deve ter o formato <prefixo>-<NNN>'),
    level: z.enum(LEVELS),
    topic: z.enum(TOPICS),
    statement: z.string().trim().min(20).max(220),
    answer: z.boolean(),
    explanation: z.string().trim().min(40).max(400),
    sourceUrl: z
      .url({ protocol: /^https$/ })
      .refine(
        (url) => (ALLOWED_SOURCE_HOSTS as readonly string[]).includes(new URL(url).hostname),
        'sourceUrl deve estar num domínio oficial',
      ),
    verifiedAt: z
      .string()
      .regex(ISO_DATE, 'verifiedAt deve ser YYYY-MM-DD')
      .refine(isRealDate, 'verifiedAt não é uma data válida')
      .refine((d) => d <= todayIso(), 'verifiedAt não pode ser no futuro'),
  })
  .strict()
  .refine((q) => q.id.startsWith(`${TOPIC_ID_PREFIX[q.topic]}-`), {
    message: 'o prefixo do id não combina com o tema',
    path: ['id'],
  })

export const questionBankSchema = z.array(questionSchema)
