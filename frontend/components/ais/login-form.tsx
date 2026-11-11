'use client'

import { useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { formatApiError } from '@/lib/api'

export function LoginForm({
  onLogin,
}: {
  onLogin: (email: string, password: string) => Promise<void>
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsLoading(true)
    try {
      await onLogin(email.trim(), password)
    } catch (loginError) {
      setError(formatApiError(loginError, 'Prihlásenie zlyhalo. Skúste to znova.'))
    } finally {
      setIsLoading(false)
    }
  }

  const inputClass =
    'w-full rounded-lg border border-slate-300 p-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20'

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

        {error && (
          <div role="alert" className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
              Univerzitný e-mail
            </label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              required
              placeholder="meno@tuke.sk"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={inputClass}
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
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={inputClass}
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
          Demo účty: student@tuke.sk · teacher@tuke.sk (heslo: password123)
        </p>
      </div>
    </main>
  )
}
