'use client'

import { useEffect, useState } from 'react'
import { AUTH_ROLE_KEY, AUTH_TOKEN_KEY, initialEnrolments, type Enrolment } from '@/lib/ais-data'
import { LoginForm } from './login-form'
import { TopNav, type PortalTab } from './top-nav'
import { SubjectsView } from './subjects-view'
import { TimetableView } from './timetable-view'
import { ExamsView } from './exams-view'
import { DocumentsView } from './documents-view'
import { EnrolModal } from './enrol-modal'
import { EnrollmentView } from './enrollment/enrollment-view'

type AuthState = 'checking' | 'signed-out' | 'signed-in'

export function PortalApp() {
  const [auth, setAuth] = useState<AuthState>('checking')
  const [activeTab, setActiveTab] = useState<PortalTab>('predmety')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [enrolments, setEnrolments] = useState<Enrolment[]>(initialEnrolments)

  useEffect(() => {
    setAuth(window.localStorage.getItem(AUTH_TOKEN_KEY) ? 'signed-in' : 'signed-out')
  }, [])

  function handleLogin() {
    setActiveTab('predmety')
    setAuth('signed-in')
  }

  function handleLogout() {
    window.localStorage.removeItem(AUTH_TOKEN_KEY)
    window.localStorage.removeItem(AUTH_ROLE_KEY)
    setIsModalOpen(false)
    setActiveTab('predmety')
    setAuth('signed-out')
  }

  function handleEnrol(code: string) {
    setEnrolments((current) =>
      current.some((e) => e.code === code)
        ? current
        : [...current, { code, continuousPoints: 0, examPoints: null, grade: null }],
    )
  }

  function handleUnenrol(code: string) {
    setEnrolments((current) => current.filter((e) => e.code !== code))
  }

  if (auth === 'checking') {
    return <div className="min-h-screen bg-slate-100" aria-busy="true" />
  }

  if (auth === 'signed-out') {
    return <LoginForm onSuccess={handleLogin} />
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <TopNav activeTab={activeTab} onTabChange={setActiveTab} onLogout={handleLogout} />
      <main className="mx-auto max-w-5xl p-4 sm:p-6">
        {activeTab === 'predmety' && (
          <SubjectsView enrolments={enrolments} onOpenEnrol={() => setIsModalOpen(true)} />
        )}
        {activeTab === 'zapis' && (
          <EnrollmentView enrolments={enrolments} onEnrol={handleEnrol} onUnenrol={handleUnenrol} />
        )}
        {activeTab === 'rozvrh' && <TimetableView />}
        {activeTab === 'skusky' && <ExamsView />}
        {activeTab === 'dokumenty' && <DocumentsView />}
      </main>
      {isModalOpen && (
        <EnrolModal enrolments={enrolments} onEnrol={handleEnrol} onClose={() => setIsModalOpen(false)} />
      )}
    </div>
  )
}