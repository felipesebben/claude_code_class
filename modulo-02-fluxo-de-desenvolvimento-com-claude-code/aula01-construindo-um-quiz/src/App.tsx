import { Navigate, Route, Routes } from 'react-router'
import { Footer } from './components/Footer'
import { HomePage } from './features/home/HomePage'

export function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Footer />
    </>
  )
}
