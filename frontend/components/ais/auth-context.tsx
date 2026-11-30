'use client'

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  ApiError,
  apiRequest,
  AUTH_TOKEN_KEY,
  translateApiError,
  type TokenResponse,
  type UserProfile,
} from '@/lib/api'

interface AuthContextValue {
  user: UserProfile | null
  isAuthLoading: boolean
  authError: string | null
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isAuthLoading, setIsAuthLoading] = useState(true)
  const [authError, setAuthError] = useState<string | null>(null)

  useEffect(() => {
    const token = window.localStorage.getItem(AUTH_TOKEN_KEY)
    if (!token) {
      setIsAuthLoading(false)
      return
    }

    apiRequest<UserProfile>('/auth/me', {}, token)
      .then(setUser)
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          window.localStorage.removeItem(AUTH_TOKEN_KEY)
          setUser(null)
          return
        }
        setAuthError(translateApiError(error))
      })
      .finally(() => setIsAuthLoading(false))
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
      setAuthError(null)
    } catch (error) {
      window.localStorage.removeItem(AUTH_TOKEN_KEY)
      throw error
    }
  }

  function logout() {
    window.localStorage.removeItem(AUTH_TOKEN_KEY)
    for (const key of Object.keys(window.sessionStorage)) {
      if (key.startsWith('ais_active_tab_')) {
        window.sessionStorage.removeItem(key)
      }
    }
    setUser(null)
    setAuthError(null)
  }

  const value = useMemo(
    () => ({ user, isAuthLoading, authError, login, logout }),
    [user, isAuthLoading, authError],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
