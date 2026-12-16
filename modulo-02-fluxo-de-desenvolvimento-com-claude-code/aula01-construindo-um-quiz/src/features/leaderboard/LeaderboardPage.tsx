import { useRef, type KeyboardEvent } from 'react'
import { useSearchParams } from 'react-router'
import { errorMessage, formatDateTime } from '../../components/format'
import { PageTitle } from '../../components/PageTitle'
import ui from '../../components/ui.module.css'
import { useAsync } from '../../components/useAsync'
import { useRepository } from '../../data/repositoryContext'
import { MODE_LABELS } from '../../domain/labels'
import { isMode, MODES, type Mode } from '../../domain/types'
import styles from './LeaderboardPage.module.css'

export function LeaderboardPage() {
  const repository = useRepository()
  const [params, setParams] = useSearchParams()
  const requested = params.get('modo') ?? ''
  const mode: Mode = isMode(requested) ? requested : 'beginner'
  const { state } = useAsync(() => repository.getLeaderboard(mode, 20), mode)
  const tabs = useRef<Record<string, HTMLButtonElement | null>>({})

  function select(next: Mode, focus = false) {
    setParams({ modo: next }, { replace: true })
    if (focus) tabs.current[next]?.focus()
  }

  // Tabs pattern: arrows move between tabs, Home/End jump to the ends.
  function onTabKeyDown(event: KeyboardEvent) {
    const i = MODES.indexOf(mode)
    const target =
      event.key === 'ArrowRight'
        ? MODES[(i + 1) % MODES.length]
        : event.key === 'ArrowLeft'
          ? MODES[(i - 1 + MODES.length) % MODES.length]
          : event.key === 'Home'
            ? MODES[0]
            : event.key === 'End'
              ? MODES[MODES.length - 1]
              : null
    if (target) {
      event.preventDefault()
      select(target, true)
    }
  }

  return (
    <div className={`${ui.page} ${ui.stack}`}>
      <PageTitle documentTitle="Ranking">Ranking</PageTitle>

      <div role="tablist" aria-label="Modo" className={styles.tabs} onKeyDown={onTabKeyDown}>
        {MODES.map((m) => (
          <button
            key={m}
            ref={(el) => {
              tabs.current[m] = el
            }}
            type="button"
            role="tab"
            id={`tab-${m}`}
            aria-selected={m === mode}
            aria-controls="ranking-panel"
            tabIndex={m === mode ? 0 : -1}
            className={styles.tab}
            onClick={() => select(m)}
          >
            {MODE_LABELS[m]}
          </button>
        ))}
      </div>

      <div
        id="ranking-panel"
        role="tabpanel"
        aria-labelledby={`tab-${mode}`}
        className={`${ui.card} ${ui.stack}`}
      >
        {state.status === 'loading' && <p role="status">Carregando…</p>}
        {state.status === 'error' && (
          <p className={ui.alert} role="alert">
            {errorMessage(state.error)}
          </p>
        )}
        {state.status === 'success' && state.data.length === 0 && (
          <p>Ninguém publicou uma nota neste modo ainda.</p>
        )}
        {state.status === 'success' && state.data.length > 0 && (
          <table className={styles.table}>
            <caption className={ui.srOnly}>Top 20 do modo {MODE_LABELS[mode]}</caption>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Apelido</th>
                <th scope="col">Nota</th>
                <th scope="col">Data</th>
              </tr>
            </thead>
            <tbody>
              {state.data.map((entry) => (
                <tr key={entry.position} className={entry.isMe ? styles.me : undefined}>
                  <td>{entry.position}</td>
                  <td>
                    {entry.nickname}
                    {entry.isMe && <span className={styles.you}> (você)</span>}
                  </td>
                  <td>{entry.score}</td>
                  <td>{formatDateTime(entry.achievedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className={ui.muted}>Empates ficam com quem atingiu a nota primeiro.</p>
      </div>
    </div>
  )
}
