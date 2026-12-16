import { useId, useState, type FormEvent } from 'react'
import { Button, ButtonLink } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { errorMessage } from '../../components/format'
import ui from '../../components/ui.module.css'
import { useRepository } from '../../data/repositoryContext'
import { MODE_LABELS } from '../../domain/labels'
import { NICKNAME_MAX, validateNickname } from '../../domain/nickname'
import type { Mode } from '../../domain/types'

export const LAST_NICKNAME_KEY = 'quiz:last-nickname'

function readLastNickname(): string {
  try {
    return localStorage.getItem(LAST_NICKNAME_KEY) ?? ''
  } catch {
    return ''
  }
}

type Outcome = { updated: boolean; bestScore: number }

export function PublishDialog({
  open,
  onClose,
  roundId,
  mode,
}: {
  open: boolean
  onClose: () => void
  roundId: string
  mode: Mode
}) {
  const repository = useRepository()
  const titleId = useId()
  const inputId = useId()
  const errorId = useId()
  const [nickname, setNickname] = useState(readLastNickname)
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [outcome, setOutcome] = useState<Outcome | null>(null)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const result = validateNickname(nickname)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setError(null)
    setSending(true)
    try {
      const published = await repository.publishScore(roundId, result.value)
      try {
        localStorage.setItem(LAST_NICKNAME_KEY, result.value)
      } catch {
        // Storage may be unavailable (private mode); remembering is optional.
      }
      setOutcome(published)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId}>
      <div className={ui.stack}>
        <h2 id={titleId} style={{ margin: 0, fontSize: '1.2rem' }}>
          Publicar no ranking
        </h2>

        {outcome ? (
          <>
            <p role="status">
              {outcome.updated
                ? `Publicado! Sua melhor nota no modo ${MODE_LABELS[mode]} agora é ${outcome.bestScore}.`
                : `Sua nota no ranking continua ${outcome.bestScore}: só uma nota maior substitui a atual.`}
            </p>
            <div className={ui.row}>
              <ButtonLink to={`/ranking?modo=${mode}`}>Ver ranking</ButtonLink>
              <Button variant="secondary" onClick={onClose}>
                Fechar
              </Button>
            </div>
          </>
        ) : (
          <form className={ui.stack} onSubmit={onSubmit} noValidate>
            <label htmlFor={inputId}>Apelido</label>
            <input
              id={inputId}
              name="nickname"
              autoComplete="nickname"
              maxLength={NICKNAME_MAX + 10}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={`${errorId}-hint${error ? ` ${errorId}` : ''}`}
              style={{
                minHeight: 44,
                padding: '0.5rem 0.75rem',
                font: 'inherit',
                borderRadius: 8,
                border: '1px solid var(--color-border)',
              }}
            />
            <p id={`${errorId}-hint`} className={ui.muted}>
              De 3 a 20 caracteres: letras, números, espaço, _ e -. Seu apelido e sua nota ficarão
              públicos.
            </p>
            {error && (
              <p id={errorId} className={ui.alert} role="alert">
                {error}
              </p>
            )}
            <div className={ui.row}>
              <Button type="submit" disabled={sending}>
                {sending ? 'Publicando…' : 'Publicar'}
              </Button>
              <Button variant="secondary" onClick={onClose}>
                Cancelar
              </Button>
            </div>
          </form>
        )}
      </div>
    </Dialog>
  )
}
