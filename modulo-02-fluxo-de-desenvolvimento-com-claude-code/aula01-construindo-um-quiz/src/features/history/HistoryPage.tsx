import { Link } from 'react-router'
import { ButtonLink } from '../../components/Button'
import { errorMessage, formatDateTime } from '../../components/format'
import { PageTitle } from '../../components/PageTitle'
import ui from '../../components/ui.module.css'
import { useAsync } from '../../components/useAsync'
import { useRepository } from '../../data/repositoryContext'
import { MODE_LABELS } from '../../domain/labels'
import { MODES, type HistoryItem, type Mode } from '../../domain/types'
import styles from './HistoryPage.module.css'

/** Rounds fetched for the best-score summary; the list shows the latest 20 (PRD 7.2). */
const FETCH_LIMIT = 100
const SHOWN = 20

function bestByMode(items: HistoryItem[]): Partial<Record<Mode, number>> {
  const best: Partial<Record<Mode, number>> = {}
  for (const item of items) best[item.mode] = Math.max(best[item.mode] ?? 0, item.score)
  return best
}

export function HistoryPage() {
  const repository = useRepository()
  const { state } = useAsync(() => repository.listHistory(FETCH_LIMIT), 'history')

  return (
    <div className={`${ui.page} ${ui.stack}`}>
      <PageTitle documentTitle="Histórico">Histórico</PageTitle>
      <p className={ui.muted}>
        Seu histórico fica salvo neste navegador. Se você limpar os dados do navegador, ele se
        perde.
      </p>

      {state.status === 'loading' && <p role="status">Carregando…</p>}
      {state.status === 'error' && (
        <p className={ui.alert} role="alert">
          {errorMessage(state.error)}
        </p>
      )}
      {state.status === 'success' && state.data.length === 0 && (
        <div className={`${ui.card} ${ui.stack}`}>
          <p>Você ainda não terminou nenhuma rodada.</p>
          <div className={ui.row}>
            <ButtonLink to="/">Jogar agora</ButtonLink>
          </div>
        </div>
      )}
      {state.status === 'success' && state.data.length > 0 && (
        <>
          <section className={`${ui.card} ${ui.stack}`} aria-labelledby="best">
            <h2 id="best" className={styles.heading}>
              Melhor nota por modo
            </h2>
            <dl className={styles.best}>
              {MODES.map((mode) => (
                <div key={mode}>
                  <dt>{MODE_LABELS[mode]}</dt>
                  <dd>{bestByMode(state.data)[mode] ?? '—'}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className={ui.stack} aria-labelledby="latest">
            <h2 id="latest" className={styles.heading}>
              Últimas rodadas
            </h2>
            <ol className={styles.list}>
              {state.data.slice(0, SHOWN).map((item) => (
                <li key={item.roundId}>
                  <Link to={`/resultado/${item.roundId}`} className={styles.item}>
                    <span>{MODE_LABELS[item.mode]}</span>
                    <span className={styles.score}>{item.score} de 10</span>
                    <span className={ui.muted}>{formatDateTime(item.finishedAt)}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
    </div>
  )
}
