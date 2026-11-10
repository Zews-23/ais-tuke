'use client'

import { useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { AUTH_ROLE_KEY, AUTH_TOKEN_KEY } from '@/lib/ais-data'

const TUKE_EMAIL = /^[^\s@]+@tuke\.sk$/i

export function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [hasError, setHasError] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setHasError(false)
    setIsLoading(true)

    window.setTimeout(() => {
      setIsLoading(false)
      if (!TUKE_EMAIL.test(email.trim()) || password.length === 0) {
        setHasError(true)
        return
      }
      window.localStorage.setItem(AUTH_TOKEN_KEY, crypto.randomUUID())
      window.localStorage.setItem(AUTH_ROLE_KEY, 'student')
      onSuccess()
    }, 800)
  }

  const inputClass =
    'w-full rounded-lg border p-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20'

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-lg">
        <div className="mb-6 text-center">
          <div
            className="mx-auto mb-3 flex size-11 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white"
            aria-hidden="true"
          >
            TU
          </div>
          <h1 className="text-2xl font-bold text-slate-800">AIS TUKE</h1>
          <p className="mt-1 text-sm text-slate-500">Akademický informačný systém</p>
        </div>

        {hasError && (
          <div role="alert" className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
            Prihlásenie zlyhalo. Skontrolujte svoje údaje.
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
              Univerzitný e-mail (MAIS)
            </label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              placeholder="meno.priezvisko@tuke.sk"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={hasError}
              className={`${inputClass} ${hasError ? 'border-red-300' : 'border-slate-300'}`}
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">
              Heslo
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={hasError}
              className={`${inputClass} ${hasError ? 'border-red-300' : 'border-slate-300'}`}
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isLoading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {isLoading ? 'Prihlasujem...' : 'Prihlásiť sa'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-400">
          {'Demo: akýkoľvek e-mail končiaci na '}
          <span className="font-mono">@tuke.sk</span>
          {' a neprázdne heslo.'}
        </p>
      </div>
    </main>
  )
}
