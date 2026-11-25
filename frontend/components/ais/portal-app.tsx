'use client'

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
      <PortalContent />
    </AuthProvider>
  )
}

function PortalContent() {
  const { user, loading, login, logout } = useAuth()

  if (loading) {
    return <div className="min-h-screen bg-slate-100" aria-busy="true" />
  }

  if (!user) {
    return <LoginForm onLogin={login} />
  }

  const role = roleOf(user)
  return (
    <div className="min-h-screen bg-slate-50">
      <TopNav user={user} onLogout={logout} />
      <main className="mx-auto max-w-6xl p-4 sm:p-6">
        {role === 'student' && <StudentDashboard user={user} />}
        {role === 'teacher' && <TeacherDashboard user={user} />}
        {role === 'admin' && <AdminDashboard user={user} />}
      </main>
    </div>
  )
}
