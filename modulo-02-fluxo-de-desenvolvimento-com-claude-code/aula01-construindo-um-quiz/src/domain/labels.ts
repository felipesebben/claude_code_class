import type { Mode, Topic } from './types'

export const MODE_LABELS: Record<Mode, string> = {
  beginner: 'Iniciante',
  intermediate: 'Intermediário',
  advanced: 'Avançado',
  mixed: 'Misto',
}

export const TOPIC_LABELS: Record<Topic, string> = {
  fundamentals: 'Fundamentos e negócio',
  'daily-use': 'Uso diário',
  extensibility: 'Extensibilidade',
  automation: 'Automação avançada',
}
