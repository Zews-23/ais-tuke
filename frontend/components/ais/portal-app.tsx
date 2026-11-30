'use client'

import { Suspense } from 'react'
import { Loader2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { AuthProvider, useAuth } from './auth-context'
import { AdminDashboard } from './admin-dashboard'
import { LoginForm } from './login-form'
import { StudentDashboard } from './student-dashboard'
import { TeacherDashboard } from './teacher-dashboard'
import { TopNav } from './top-nav'
import { roleOf } from '@/lib/api'

export function PortalApp() {
  return (
    <AuthProvider>
      <Suspense fallback={<AuthLoadingScreen />}>
        <PortalContent />
      </Suspense>
    </AuthProvider>
  )
}

function PortalContent() {
  const { user, isAuthLoading, authError, login, logout } = useAuth()
  const router = useRouter()

  if (isAuthLoading) {
    return <AuthLoadingScreen />
  }

  if (!user) {
    if (authError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <p role="alert" className="text-sm text-slate-600">
              Nepodarilo sa overiť prihlásenie: {authError}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Skúsiť znova
            </button>
          </div>
        </div>
      )
    }
    return <LoginForm onLogin={login} />
  }

  const role = roleOf(user)
  function handleLogout() {
    logout()
    router.replace('/')
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <TopNav user={user} onLogout={handleLogout} />
      <main className="mx-auto max-w-6xl p-4 sm:p-6">
        {role === 'student' && <StudentDashboard user={user} />}
        {role === 'teacher' && <TeacherDashboard user={user} />}
        {role === 'admin' && <AdminDashboard user={user} />}
      </main>
    </div>
  )
}

function AuthLoadingScreen() {
  return (
    <div
      className="flex min-h-screen items-center justify-center bg-slate-50"
      aria-busy="true"
      aria-label="Overujem prihlásenie"
    >
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-6 py-4 text-sm font-medium text-slate-600 shadow-sm">
        <Loader2 className="size-5 animate-spin text-blue-600" aria-hidden="true" />
        Overujem prihlásenie…
      </div>
    </div>
  )
}
