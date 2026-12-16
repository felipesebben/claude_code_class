import type { AnswerFeedback, PublicQuestion } from '../../domain/types'

/**
 * The round as a state machine (PRD 11.1):
 * loading → answering ⇄ submitting → feedback → answering (next) … → finishing.
 */
export type QuizState =
  | { phase: 'loading' }
  | { phase: 'error'; message: string }
  | {
      phase: 'answering' | 'submitting' | 'feedback' | 'finishing'
      roundId: string
      questions: PublicQuestion[]
      index: number
      userAnswer: boolean | null
      feedback: AnswerFeedback | null
      message: string | null
    }

export type QuizAction =
  | { type: 'started'; roundId: string; questions: PublicQuestion[] }
  | { type: 'startFailed'; message: string }
  | { type: 'answer'; value: boolean }
  | { type: 'answered'; feedback: AnswerFeedback }
  | { type: 'answerFailed'; message: string }
  | { type: 'next' }
  | { type: 'finish' }
  | { type: 'finishFailed'; message: string }

export const initialQuizState: QuizState = { phase: 'loading' }

export function quizReducer(state: QuizState, action: QuizAction): QuizState {
  switch (action.type) {
    case 'started':
      return {
        phase: 'answering',
        roundId: action.roundId,
        questions: action.questions,
        index: 0,
        userAnswer: null,
        feedback: null,
        message: null,
      }
    case 'startFailed':
      return { phase: 'error', message: action.message }
  }

  if (state.phase === 'loading' || state.phase === 'error') return state

  switch (action.type) {
    case 'answer':
      // One answer per question: ignore while submitting or after feedback.
      if (state.phase !== 'answering') return state
      return { ...state, phase: 'submitting', userAnswer: action.value, message: null }
    case 'answered':
      if (state.phase !== 'submitting') return state
      return { ...state, phase: 'feedback', feedback: action.feedback }
    case 'answerFailed':
      if (state.phase !== 'submitting') return state
      return { ...state, phase: 'answering', userAnswer: null, message: action.message }
    case 'next':
      if (state.phase !== 'feedback' || state.index >= state.questions.length - 1) return state
      return {
        ...state,
        phase: 'answering',
        index: state.index + 1,
        userAnswer: null,
        feedback: null,
        message: null,
      }
    case 'finish':
      if (state.phase !== 'feedback' || state.index !== state.questions.length - 1) return state
      return { ...state, phase: 'finishing', message: null }
    case 'finishFailed':
      if (state.phase !== 'finishing') return state
      return { ...state, phase: 'feedback', message: action.message }
  }
}
