import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Header from './components/Header'
import ChatPanel from './components/ChatPanel'
import Home from './pages/Home'
import CourseDetail from './pages/CourseDetail'
import Timetable from './pages/Timetable'

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/courses/:id" element={<CourseDetail />} />
            <Route path="/timetable" element={<Timetable />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <ChatPanel />
      </div>
    </BrowserRouter>
  )
}
