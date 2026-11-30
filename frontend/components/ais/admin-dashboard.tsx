'use client'

import { useEffect, useState } from 'react'
import { AlertCircle, BookOpen, GraduationCap, Loader2, Users } from 'lucide-react'
import { apiRequest, translateApiError, type AdminOverview, type UserProfile } from '@/lib/api'
import { PageHeader } from './page-header'
import { usePortalTab } from './use-portal-tab'

const adminTabs = ['overview'] as const

export function AdminDashboard({ user }: { user: UserProfile }) {
  usePortalTab('admin', adminTabs, 'overview')
  const [overview, setOverview] = useState<AdminOverview | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    apiRequest<AdminOverview>('/admin/overview')
      .then(setOverview)
      .catch((requestError: unknown) =>
        setError(translateApiError(requestError)),
      )
  }, [])

  const metrics = overview
    ? [
        { label: 'Používatelia', value: overview.user_count, icon: <Users className="size-5" /> },
        { label: 'Študenti', value: overview.student_count, icon: <GraduationCap className="size-5" /> },
        { label: 'Učitelia', value: overview.teacher_count, icon: <Users className="size-5" /> },
        { label: 'Predmety', value: overview.course_count, icon: <BookOpen className="size-5" /> },
        { label: 'Zápisy', value: overview.enrolment_count, icon: <BookOpen className="size-5" /> },
        { label: 'Čakajúce známky', value: overview.pending_grade_count, icon: <GraduationCap className="size-5" /> },
      ]
    : []

  return (
    <>
      <PageHeader title="Administrácia AIS TUKE" subtitle={`Prihlásený správca: ${user.email}`} />
      {error && (
        <div role="alert" className="mb-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="size-4" />
          {error}
        </div>
      )}
      {!overview && !error ? (
        <div className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500">
          <Loader2 className="size-4 animate-spin" /> Načítavam prehľad…
        </div>
      ) : (
        <section aria-label="Administratívny prehľad" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {metrics.map((metric) => (
            <article key={metric.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">{metric.label}</p>
                <span className="text-blue-600">{metric.icon}</span>
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-800 tabular-nums">{metric.value}</p>
            </article>
          ))}
        </section>
      )}
    </>
  )
}
