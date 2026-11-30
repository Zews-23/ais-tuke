'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, BookOpen, GraduationCap, Loader2, Users } from 'lucide-react'
import {
  apiRequest,
  translateApiError,
  type Course,
  type StudentRosterEntry,
  type TeacherOverview,
  type UserProfile,
} from '@/lib/api'
import { PageHeader } from './page-header'
import { GradingTable } from './grading-table'
import { TimetableGrid } from './timetable-grid'
import { usePortalTab } from './use-portal-tab'

type TeacherTab = 'timetable' | 'grades'
const teacherTabs: readonly TeacherTab[] = ['timetable', 'grades']

export function TeacherDashboard({ user }: { user: UserProfile }) {
  const [tab, setTab] = usePortalTab('teacher', teacherTabs, 'timetable')
  const [courses, setCourses] = useState<Course[]>([])
  const [overview, setOverview] = useState<TeacherOverview | null>(null)
  const [selectedCode, setSelectedCode] = useState('')
  const [students, setStudents] = useState<StudentRosterEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [rosterLoading, setRosterLoading] = useState(false)
  const [pendingOnly, setPendingOnly] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      apiRequest<Course[]>('/teacher/courses'),
      apiRequest<TeacherOverview>('/teacher/overview'),
    ])
      .then(([teacherCourses, teacherOverview]) => {
        setCourses(teacherCourses)
        setOverview(teacherOverview)
        setSelectedCode(teacherCourses[0]?.code ?? '')
      })
      .catch((requestError: unknown) =>
        setError(translateApiError(requestError)),
      )
      .finally(() => setLoading(false))
  }, [])

  const loadRoster = useCallback(async () => {
    if (!selectedCode) {
      setStudents([])
      return
    }
    setRosterLoading(true)
    try {
      const roster = await apiRequest<StudentRosterEntry[]>(
        `/teacher/courses/${encodeURIComponent(selectedCode)}/students`,
      )
      setStudents(roster)
      setError(null)
    } catch (requestError) {
      setError(translateApiError(requestError))
    } finally {
      setRosterLoading(false)
    }
  }, [selectedCode])

  useEffect(() => {
    void loadRoster()
  }, [loadRoster])

  const filteredStudents = useMemo(
    () => pendingOnly
      ? students.filter((entry) => !entry.grade?.final_grade)
      : students,
    [pendingOnly, students],
  )
  const selectedCourse = courses.find((course) => course.code === selectedCode)

  async function refreshAfterSave() {
    await Promise.all([
      loadRoster(),
      apiRequest<TeacherOverview>('/teacher/overview').then(setOverview),
    ])
  }

  if (loading) {
    return <DashboardLoading />
  }

  return (
    <>
      <PageHeader
        title={`Učiteľský portál${user.title_before ? ` · ${user.title_before}` : ''}`}
        subtitle={user.department ? `Katedra ${user.department}` : user.email}
      />

      <nav className="mb-5 overflow-x-auto border-b border-slate-200" aria-label="Učiteľský portál">
        <div className="flex min-w-max gap-1">
          {([
            { id: 'timetable', label: 'Rozvrh výučby' },
            { id: 'grades', label: 'Zadávanie známok' },
          ] as const).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-current={tab === item.id ? 'page' : undefined}
              className={`border-b-2 px-4 py-3 text-sm font-medium ${
                tab === item.id
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </nav>

      {error && (
        <div role="alert" className="mb-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="size-4 shrink-0" />
          {error}
        </div>
      )}

      {tab === 'timetable' && (
        <section>
          <div className="mb-4 grid gap-4 sm:grid-cols-3">
            <MetricCard label="Garantované predmety" value={overview?.course_count ?? 0} icon={<BookOpen className="size-5" />} />
            <MetricCard label="Zapísaní študenti" value={overview?.student_count ?? 0} icon={<Users className="size-5" />} />
            <MetricCard label="Čakajú na hodnotenie" value={overview?.pending_grade_count ?? 0} icon={<GraduationCap className="size-5" />} />
          </div>
          <TimetableGrid endpoint="/timetable/teacher" />
        </section>
      )}

      {tab === 'grades' && <section className="mb-5 grid gap-4 sm:grid-cols-3">
        <MetricCard label="Garantované predmety" value={overview?.course_count ?? 0} icon={<BookOpen className="size-5" />} />
        <MetricCard label="Zapísaní študenti" value={overview?.student_count ?? 0} icon={<Users className="size-5" />} />
        <MetricCard label="Čakajú na hodnotenie" value={overview?.pending_grade_count ?? 0} icon={<GraduationCap className="size-5" />} />
      </section>}

      {tab === 'grades' && <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-slate-800">Hodnotenie študentov</h2>
            <p className="mt-1 text-sm text-slate-500">Vyberte predmet a zapíšte body alebo výslednú známku.</p>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <span>Predmet</span>
            <select
              value={selectedCode}
              onChange={(event) => setSelectedCode(event.target.value)}
              className="max-w-64 rounded-lg border border-slate-300 bg-white px-3 py-2"
            >
              {courses.length === 0 && <option value="">Bez garantovaných predmetov</option>}
              {courses.map((course) => (
                <option key={course.code} value={course.code}>{course.code} — {course.title}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
          <p className="text-sm text-slate-600">
            {selectedCourse ? `${selectedCourse.code} · ${students.length} študentov` : 'Vyberte predmet'}
          </p>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={pendingOnly}
              onChange={(event) => setPendingOnly(event.target.checked)}
              className="size-4 accent-blue-600"
            />
            Len neuzavreté známky
          </label>
        </div>

        {rosterLoading ? (
          <DashboardLoading />
        ) : selectedCourse ? (
          <GradingTable students={filteredStudents} onSaved={refreshAfterSave} />
        ) : (
          <p className="p-8 text-center text-sm text-slate-500">Nemáte priradené žiadne predmety.</p>
        )}
      </section>}
    </>
  )
}

function MetricCard({
  label,
  value,
  icon,
}: {
  label: string
  value: number
  icon: React.ReactNode
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{label}</p>
        <span className="text-blue-600">{icon}</span>
      </div>
      <p className="mt-2 text-2xl font-bold text-slate-800 tabular-nums">{value}</p>
    </div>
  )
}

function DashboardLoading() {
  return (
    <div className="flex items-center justify-center gap-2 p-8 text-sm text-slate-500">
      <Loader2 className="size-4 animate-spin" />
      Načítavam údaje…
    </div>
  )
}
