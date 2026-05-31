import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/useAuthStore'
import { useBasketStore } from '../store/useBasketStore'
import AuthModal from './AuthModal'

export default function Header() {
  const { user, isLoggedIn, setAuth, logout } = useAuthStore()
  const count = useBasketStore((s) => s.count())
  const [showAuth, setShowAuth] = useState(false)
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <>
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white text-sm font-bold">H</span>
              </div>
              <span className="font-bold text-gray-900 text-lg hidden sm:block">HYU 대학생활</span>
            </Link>
            <nav className="flex items-center gap-1">
              <Link to="/" className="px-3 py-2 text-sm font-medium text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                강의 목록
              </Link>
              <Link to="/timetable" className="px-3 py-2 text-sm font-medium text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                시간표 생성
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/timetable" className="relative p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              {count > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-blue-600 text-white text-xs rounded-full flex items-center justify-center font-medium">
                  {count}
                </span>
              )}
            </Link>

            {isLoggedIn() ? (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600 hidden sm:block">{user?.username}</span>
                <button onClick={handleLogout} className="btn-secondary text-sm py-1.5">
                  로그아웃
                </button>
              </div>
            ) : (
              <button onClick={() => setShowAuth(true)} className="btn-primary text-sm py-1.5">
                로그인
              </button>
            )}
          </div>
        </div>
      </header>

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} onSuccess={setAuth} />}
    </>
  )
}
