'use client'

import { useEffect, useState } from 'react'
import { AlertCircle, Loader2 } from 'lucide-react'
import {
  ACADEMIC_YEAR,
  apiRequest,
  translateApiError,
  type StudentStudyPlan,
  type StudyPlanCourse,
} from '@/lib/api'

const semesters = {
  ZIMNY: 'Zimný semester',
  LETNY: 'Letný semester',
} as const

const states: Record<StudyPlanCourse['state'], { label: string; style: string }> = {
  RECOMMENDED: { label: 'Odporúčaný', style: 'bg-slate-100 text-slate-700' },
  ENROLLED: { label: 'ZAPÍSANÝ', style: 'bg-blue-50 text-blue-700' },
  COMPLETED: { label: 'ABSOLVOVANÝ', style: 'bg-green-50 text-green-700' },
  NOT_COMPLETED: { label: 'NEABSOLVOVANÝ', style: 'bg-red-50 text-red-700' },
}

export function StudentStudyPlan() {
  const [plan, setPlan] = useState<StudentStudyPlan | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    apiRequest<StudentStudyPlan>(`/student/study-plan?academic_year=${encodeURIComponent(ACADEMIC_YEAR)}`)
      .then(setPlan)
      .catch((requestError: unknown) =>
        setError(translateApiError(requestError)),
      )
  }, [])

  if (error) {
    return (
      <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        <AlertCircle className="size-4" /> {error}
      </div>
    )
  }
  if (!plan) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-12 text-sm text-slate-500">
        <Loader2 className="size-4 animate-spin" /> Načítavam študijný plán…
      </div>
    )
  }

  const hasEnrolledCourses = plan.semesters.some((semester) =>
    semester.courses.some((entry) => entry.state === 'ENROLLED'),
  )
  const hasGrades = plan.semesters.some((semester) =>
    semester.courses.some((entry) => entry.grade !== null),
  )

  return (
    <div className="space-y-5">
      {!hasEnrolledCourses && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
          Zatiaľ nemáte zapísané žiadne predmety.
        </div>
      )}
      {!hasGrades && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
          Zatiaľ nemáte žiadne hodnotenia.
        </div>
      )}
      {plan.semesters.map((semester) => (
        <section key={semester.semester} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-800">{semesters[semester.semester]}</h2>
              <p className="mt-1 text-xs text-slate-500">Akademický rok {plan.academic_year}</p>
            </div>
            <p className="text-sm font-medium text-slate-600">
              {semester.completed_ects} / {plan.required_ects} ECTS získané · {semester.enrolled_ects} ECTS zapísané
            </p>
          </header>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Predmet</th>
                  <th className="px-3 py-3 font-medium">ECTS</th>
                  <th className="px-3 py-3 font-medium">Priebežné / 40</th>
                  <th className="px-3 py-3 font-medium">Skúška / 60</th>
                  <th className="px-3 py-3 font-medium">Známka</th>
                  <th className="px-5 py-3 font-medium">Stav</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {semester.courses.map((entry) => (
                  <tr key={entry.course.code}>
                    <td className="px-5 py-3">
                      <span className="font-mono font-semibold">{entry.course.code}</span>
                      <span className="ml-2 text-slate-600">{entry.course.title}</span>
                    </td>
                    <td className="px-3 py-3">{entry.course.credits}</td>
                    <td className="px-3 py-3">{entry.midterm_points ?? '—'}</td>
                    <td className="px-3 py-3">{entry.exam_points ?? '—'}</td>
                    <td className="px-3 py-3 font-semibold">{entry.grade ?? '—'}</td>
                    <td className="px-5 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${states[entry.state].style}`}>
                        {states[entry.state].label}
                      </span>
                    </td>
                  </tr>
                ))}
                {semester.courses.length === 0 && (
                  <tr><td colSpan={6} className="px-5 py-8 text-center text-slate-500">V tomto semestri nie sú predmety.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  )
}
