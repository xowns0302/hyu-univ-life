import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AuthResponse } from '../types'

interface AuthState {
  token: string | null
  user: { userId: string; username: string; email: string } | null
  setAuth: (auth: AuthResponse) => void
  logout: () => void
  isLoggedIn: () => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      setAuth: (auth) => {
        localStorage.setItem('token', auth.token)
        set({
          token: auth.token,
          user: { userId: auth.userId, username: auth.username, email: auth.email },
        })
      },
      logout: () => {
        localStorage.removeItem('token')
        set({ token: null, user: null })
      },
      isLoggedIn: () => !!get().token,
    }),
    { name: 'hyu-auth' }
  )
)
