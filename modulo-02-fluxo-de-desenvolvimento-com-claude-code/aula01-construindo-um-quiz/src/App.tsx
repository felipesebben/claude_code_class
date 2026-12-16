import { Navigate, Route, Routes, useLocation, useParams } from 'react-router'
import { ErrorBoundary } from './components/ErrorBoundary'
import { Layout } from './components/Layout'
import { isMode } from './domain/types'
import { HistoryPage } from './features/history/HistoryPage'
import { HomePage } from './features/home/HomePage'
import { LeaderboardPage } from './features/leaderboard/LeaderboardPage'
import { QuizPage } from './features/quiz/QuizPage'
import { ResultPage } from './features/result/ResultPage'

function QuizRoute() {
  const { mode = '' } = useParams()
  const location = useLocation()
  if (!isMode(mode)) return <Navigate to="/" replace />
  // A new key on every navigation guarantees a fresh round, even from /quiz/x to /quiz/x.
  return <QuizPage key={location.key} mode={mode} />
}

function ResultRoute() {
  const { roundId = '' } = useParams()
  return <ResultPage key={roundId} roundId={roundId} />
}

export function App() {
  return (
    <Layout>
      <ErrorBoundary>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/quiz/:mode" element={<QuizRoute />} />
          <Route path="/resultado/:roundId" element={<ResultRoute />} />
          <Route path="/historico" element={<HistoryPage />} />
          <Route path="/ranking" element={<LeaderboardPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ErrorBoundary>
    </Layout>
  )
}
