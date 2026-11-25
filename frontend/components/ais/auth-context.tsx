'use client'

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { apiRequest, AUTH_TOKEN_KEY, type TokenResponse, type UserProfile } from '@/lib/api'

interface AuthContextValue {
  user: UserProfile | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = window.localStorage.getItem(AUTH_TOKEN_KEY)
    if (!token) {
      setLoading(false)
      return
    }

    apiRequest<UserProfile>('/auth/me', {}, token)
      .then(setUser)
      .catch(() => {
        window.localStorage.removeItem(AUTH_TOKEN_KEY)
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [])

  async function login(email: string, password: string) {
    const body = new URLSearchParams({ username: email, password })
    const tokenResponse = await apiRequest<TokenResponse>('/auth/login', {
      method: 'POST',
      body,
    })
    window.localStorage.setItem(AUTH_TOKEN_KEY, tokenResponse.access_token)
    try {
      const profile = await apiRequest<UserProfile>(
        '/auth/me',
        {},
        tokenResponse.access_token,
      )
      setUser(profile)
    } catch (error) {
      window.localStorage.removeItem(AUTH_TOKEN_KEY)
      throw error
    }
  }

  function logout() {
    window.localStorage.removeItem(AUTH_TOKEN_KEY)
    setUser(null)
  }

  const value = useMemo(() => ({ user, loading, login, logout }), [user, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
