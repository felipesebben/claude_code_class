import { useEffect, useId, useReducer, useRef, useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router'
import { Button, ButtonLink } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { errorMessage } from '../../components/format'
import { PageTitle } from '../../components/PageTitle'
import { RichText } from '../../components/RichText'
import ui from '../../components/ui.module.css'
import { useRepository } from '../../data/repositoryContext'
import { MODE_LABELS, TOPIC_LABELS } from '../../domain/labels'
import type { Mode } from '../../domain/types'
import { initialQuizState, quizReducer } from './quizReducer'
import styles from './QuizPage.module.css'

export function QuizPage({ mode }: { mode: Mode }) {
  const repository = useRepository()
  const navigate = useNavigate()
  const [state, dispatch] = useReducer(quizReducer, initialQuizState)
  const [confirmExit, setConfirmExit] = useState(false)
  const cardRef = useRef<HTMLElement>(null)
  const feedbackRef = useRef<HTMLDivElement>(null)
  const started = useRef(false)
  const exitTitleId = useId()

  // Start exactly one round per mount (StrictMode runs effects twice in development).
  useEffect(() => {
    if (started.current) return
    started.current = true
    repository.startRound(mode).then(
      ({ roundId, questions }) => dispatch({ type: 'started', roundId, questions }),
      (error: unknown) => dispatch({ type: 'startFailed', message: errorMessage(error) }),
    )
  }, [repository, mode])

  const index = state.phase === 'loading' || state.phase === 'error' ? -1 : state.index
  const phase = state.phase
  const waitingForAnswer = phase === 'answering'

  // Focus: the new statement when a question appears, the feedback after answering (10.1).
  // Keyed on waitingForAnswer (not phase) so a failed submit doesn't steal focus twice.
  useEffect(() => {
    if (waitingForAnswer && index >= 0) cardRef.current?.focus()
  }, [index, waitingForAnswer])
  useEffect(() => {
    if (phase === 'feedback') feedbackRef.current?.focus()
  }, [phase])

  if (state.phase === 'loading') {
    return (
      <div className={ui.page}>
        <p role="status">Sorteando as perguntas…</p>
      </div>
    )
  }

  if (state.phase === 'error') {
    return (
      <div className={`${ui.page} ${ui.stack}`}>
        <PageTitle documentTitle="Erro">Não foi possível começar</PageTitle>
        <p className={ui.alert} role="alert">
          {state.message}
        </p>
        <div className={ui.row}>
          <ButtonLink to="/">Voltar ao início</ButtonLink>
        </div>
      </div>
    )
  }

  const { roundId, questions, userAnswer, feedback, message } = state
  const question = questions[state.index]
  const total = questions.length
  const isLast = state.index === total - 1
  const answered = phase !== 'answering'

  async function answer(value: boolean) {
    if (phase !== 'answering') return
    dispatch({ type: 'answer', value })
    try {
      const result = await repository.submitAnswer(roundId, question.id, value)
      dispatch({ type: 'answered', feedback: result })
    } catch (error) {
      dispatch({ type: 'answerFailed', message: errorMessage(error) })
    }
  }

  async function advance() {
    if (phase !== 'feedback') return
    if (!isLast) {
      dispatch({ type: 'next' })
      return
    }
    dispatch({ type: 'finish' })
    try {
      await repository.finishRound(roundId)
      navigate(`/resultado/${roundId}`)
    } catch (error) {
      dispatch({ type: 'finishFailed', message: errorMessage(error) })
    }
  }

  // V/F work only while focus is inside the question card (WCAG 2.1.4, PRD 10.1).
  function onCardKeyDown(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const key = event.key.toLowerCase()
    if (key === 'v' || key === 'f') {
      event.preventDefault()
      void answer(key === 'v')
    }
  }

  // Enter moves on only when the feedback region itself has focus; on a link or button
  // inside it, Enter does that element's own action (PRD 7.2).
  function onFeedbackKeyDown(event: KeyboardEvent) {
    if (event.key === 'Enter' && event.target === event.currentTarget) {
      event.preventDefault()
      void advance()
    }
  }

  const choice = (value: boolean) => {
    if (userAnswer !== value) return undefined
    return styles.chosen
  }

  return (
    <div className={`${ui.page} ${ui.stack}`}>
      <div className={styles.top}>
        <PageTitle documentTitle={`Quiz ${MODE_LABELS[mode]}`} focusOnMount={false}>
          <span className={ui.srOnly}>Quiz </span>
          {MODE_LABELS[mode]}
        </PageTitle>
        <Button variant="ghost" onClick={() => setConfirmExit(true)}>
          Sair da rodada
        </Button>
      </div>

      <div className={styles.progress}>
        <span id="progress-label">
          Pergunta {state.index + 1} de {total}
        </span>
        <div
          className={styles.bar}
          role="progressbar"
          aria-labelledby="progress-label"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={state.index + 1}
        >
          <div className={styles.fill} style={{ width: `${((state.index + 1) / total) * 100}%` }} />
        </div>
      </div>

      <section
        ref={cardRef}
        tabIndex={-1}
        className={`${ui.card} ${ui.stack} ${styles.question}`}
        aria-labelledby="statement"
        aria-describedby="shortcut-hint"
        onKeyDown={onCardKeyDown}
      >
        <div className={ui.row}>
          <span className={ui.badge}>{TOPIC_LABELS[question.topic]}</span>
          <span className={ui.badge}>{MODE_LABELS[question.level]}</span>
        </div>
        <p id="statement" className={styles.statement}>
          <RichText text={question.statement} />
        </p>
        <div className={styles.answers}>
          <Button
            className={`${styles.answer} ${choice(true) ?? ''}`}
            disabled={answered}
            aria-pressed={userAnswer === true}
            onClick={() => void answer(true)}
          >
            Verdadeiro
          </Button>
          <Button
            className={`${styles.answer} ${choice(false) ?? ''}`}
            disabled={answered}
            aria-pressed={userAnswer === false}
            onClick={() => void answer(false)}
          >
            Falso
          </Button>
        </div>
        <p id="shortcut-hint" className={ui.muted}>
          {phase === 'submitting'
            ? 'Enviando resposta…'
            : 'Atalhos: V para verdadeiro, F para falso.'}
        </p>
      </section>

      {message && (
        <p className={ui.alert} role="alert">
          {message}
        </p>
      )}

      <div aria-live="polite" aria-atomic="true">
        {feedback && (
          <div
            ref={feedbackRef}
            tabIndex={-1}
            className={`${ui.card} ${ui.stack} ${feedback.correct ? styles.right : styles.wrong}`}
            onKeyDown={onFeedbackKeyDown}
            aria-describedby="next-hint"
          >
            <p className={styles.verdict}>
              <span aria-hidden="true">{feedback.correct ? '✓' : '✗'}</span>{' '}
              {feedback.correct ? 'Você acertou' : 'Você errou'}
            </p>
            <p className={styles.truth}>
              A afirmação é <strong>{feedback.answer ? 'verdadeira' : 'falsa'}</strong>.
            </p>
            <p className={styles.explanation}>
              <RichText text={feedback.explanation} />
            </p>
            <p>
              <a href={feedback.sourceUrl} target="_blank" rel="noopener noreferrer">
                Ler na documentação <span aria-hidden="true">↗</span>
                <span className={ui.srOnly}> (abre em nova aba)</span>
              </a>
            </p>
            <div className={ui.row}>
              <Button onClick={() => void advance()} disabled={phase === 'finishing'}>
                {phase === 'finishing' ? 'Calculando…' : isLast ? 'Ver resultado' : 'Próxima'}
              </Button>
              <span id="next-hint" className={ui.muted}>
                Enter também avança.
              </span>
            </div>
          </div>
        )}
      </div>

      <Dialog open={confirmExit} onClose={() => setConfirmExit(false)} labelledBy={exitTitleId}>
        <div className={ui.stack}>
          <h2 id={exitTitleId} className={styles.dialogTitle}>
            Sair da rodada?
          </h2>
          <p>Esta rodada não será finalizada e não vai aparecer no histórico.</p>
          <div className={ui.row}>
            <Button variant="secondary" onClick={() => setConfirmExit(false)} autoFocus>
              Continuar jogando
            </Button>
            <Button onClick={() => navigate('/')}>Sair</Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}
