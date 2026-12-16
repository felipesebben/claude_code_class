import { Link } from 'react-router'
import { useState } from 'react'
import { Button, ButtonLink } from '../../components/Button'
import { errorMessage, formatDateTime } from '../../components/format'
import { PageTitle } from '../../components/PageTitle'
import { RichText } from '../../components/RichText'
import ui from '../../components/ui.module.css'
import { useAsync } from '../../components/useAsync'
import { useRepository } from '../../data/repositoryContext'
import { MODE_LABELS, TOPIC_LABELS } from '../../domain/labels'
import { mistakes, scoreByTopic, scoreMessage, suggestedNextMode } from '../../domain/scoring'
import type { RoundSummary } from '../../domain/types'
import { PublishDialog } from './PublishDialog'
import styles from './ResultPage.module.css'

export function ResultPage({ roundId }: { roundId: string }) {
  const repository = useRepository()
  const { state } = useAsync(() => repository.getRound(roundId), roundId)

  if (state.status === 'loading') {
    return (
      <div className={ui.page}>
        <p role="status">Carregando o resultado…</p>
      </div>
    )
  }
  if (state.status === 'error') {
    return (
      <div className={`${ui.page} ${ui.stack}`}>
        <PageTitle documentTitle="Resultado">Resultado indisponível</PageTitle>
        <p className={ui.alert} role="alert">
          {errorMessage(state.error)}
        </p>
        <div className={ui.row}>
          <ButtonLink to="/">Voltar ao início</ButtonLink>
        </div>
      </div>
    )
  }
  return <ResultView summary={state.data} />
}

export function ResultView({ summary }: { summary: RoundSummary }) {
  const [publishing, setPublishing] = useState(false)
  const { mode, score, items } = summary
  const total = items.length
  const wrong = mistakes(items)
  const next = suggestedNextMode(mode, score)

  return (
    <div className={`${ui.page} ${ui.stack}`}>
      <PageTitle documentTitle="Resultado">Resultado</PageTitle>

      <section className={`${ui.card} ${ui.stack}`} aria-labelledby="score">
        <p className={ui.muted}>
          Modo {MODE_LABELS[mode]} · {formatDateTime(summary.finishedAt)}
        </p>
        <p id="score" className={styles.score}>
          {score} de {total}
        </p>
        <p className={ui.subtitle}>{scoreMessage(score)}</p>
        {next && (
          <p>
            Que tal o nível <Link to={`/quiz/${next}`}>{MODE_LABELS[next]}</Link>?
          </p>
        )}
        <div className={ui.row}>
          <ButtonLink to={`/quiz/${mode}`}>Jogar de novo</ButtonLink>
          <ButtonLink to="/" variant="secondary">
            Escolher outro nível
          </ButtonLink>
          <Button variant="secondary" onClick={() => setPublishing(true)}>
            Publicar no ranking
          </Button>
        </div>
      </section>

      <section className={`${ui.card} ${ui.stack}`} aria-labelledby="by-topic">
        <h2 id="by-topic" className={styles.heading}>
          Placar por tema
        </h2>
        <ul className={styles.topics}>
          {scoreByTopic(items).map((row) => (
            <li key={row.topic} className={styles.topic}>
              <span className={styles.topicName}>{TOPIC_LABELS[row.topic]}</span>
              <span className={styles.track} aria-hidden="true">
                <span
                  className={styles.fill}
                  style={{ width: `${(row.correct / row.total) * 100}%` }}
                />
              </span>
              <span className={styles.topicScore}>
                {row.correct}/{row.total}
                <span className={ui.srOnly}> acertos</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className={ui.stack} aria-labelledby="review">
        <h2 id="review" className={styles.heading}>
          {wrong.length === 0 ? 'Nenhum erro para revisar' : `Revise os erros (${wrong.length})`}
        </h2>
        {wrong.length > 0 && (
          <ol className={styles.review}>
            {wrong.map((item) => (
              <li key={item.id} className={`${ui.card} ${ui.stack}`}>
                <p className={styles.statement}>
                  <RichText text={item.statement} />
                </p>
                <p className={styles.truth}>
                  Você respondeu {item.userAnswer ? 'verdadeiro' : 'falso'}. A afirmação é{' '}
                  <strong>{item.answer ? 'verdadeira' : 'falsa'}</strong>.
                </p>
                <p className={styles.truth}>
                  <RichText text={item.explanation} />
                </p>
                <p className={styles.truth}>
                  <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
                    Ler na documentação <span aria-hidden="true">↗</span>
                    <span className={ui.srOnly}> (abre em nova aba)</span>
                  </a>
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>

      <PublishDialog
        open={publishing}
        onClose={() => setPublishing(false)}
        roundId={summary.roundId}
        mode={mode}
      />
    </div>
  )
}
