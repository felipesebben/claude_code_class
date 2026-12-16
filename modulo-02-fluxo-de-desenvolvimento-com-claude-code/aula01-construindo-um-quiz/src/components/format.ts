const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso))
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error && error.name === 'QuizError') return error.message
  return 'Não foi possível concluir. Tente de novo.'
}
