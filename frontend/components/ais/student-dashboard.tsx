'use client'

import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, BookOpen, GraduationCap, Loader2, Search, UserRound } from 'lucide-react'
import {
  ACADEMIC_YEAR,
  apiRequest,
  translateApiError,
  type Course,
  type Enrolment,
  type Semester,
  type StudentAnalytics,
  type StudentProfile,
  type UserProfile,
} from '@/lib/api'
import { PageHeader } from './page-header'
import { StudentStudyPlan } from './student-study-plan'
import { TimetableGrid } from './timetable-grid'
import { useToast } from './toast-provider'
import { usePortalTab } from './use-portal-tab'

type StudentTab = 'overview' | 'enrolment' | 'timetable' | 'study-plan'

const tabs: Array<{ id: StudentTab; label: string }> = [
  { id: 'overview', label: 'Prehľad & Profil' },
  { id: 'enrolment', label: 'Zápis predmetov' },
  { id: 'timetable', label: 'Rozvrh hodín' },
  { id: 'study-plan', label: 'Študijný plán & Známky' },
]
const studentTabIds = tabs.map(({ id }) => id)

const semesterNames: Record<Semester, string> = {
  ZIMNY: 'Zimný semester',
  LETNY: 'Letný semester',
}
const gradeColors: Record<string, string> = {
  A: 'bg-emerald-500',
  B: 'bg-green-500',
  C: 'bg-blue-500',
  D: 'bg-amber-500',
  E: 'bg-orange-500',
  FX: 'bg-red-500',
}
const statusColors: Record<Enrolment['status'], string> = {
  ZAPISANY: 'bg-blue-50 text-blue-700',
  ABSOLVOVANY: 'bg-green-50 text-green-700',
  NEABSOLVOVANY: 'bg-red-50 text-red-700',
}

export function StudentDashboard({ user }: { user: UserProfile }) {
  const [tab, setTab] = usePortalTab('student', studentTabIds, 'overview')
  const showToast = useToast()
  const [courses, setCourses] = useState<Course[]>([])
  const [enrolments, setEnrolments] = useState<Enrolment[]>([])
  const [profile, setProfile] = useState<StudentProfile | null>(null)
  const [analytics, setAnalytics] = useState<StudentAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [busyCourse, setBusyCourse] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [semester, setSemester] = useState<'ALL' | Semester>('ALL')
  const [error, setError] = useState<string | null>(null)

  async function refresh() {
    const [availableCourses, myEnrolments, studentProfile, studentAnalytics] = await Promise.all([
      apiRequest<Course[]>('/courses'),
      apiRequest<Enrolment[]>(`/enrolments/my-enrolments?academic_year=${encodeURIComponent(ACADEMIC_YEAR)}`),
      apiRequest<StudentProfile>(`/student/profile?academic_year=${encodeURIComponent(ACADEMIC_YEAR)}`),
      apiRequest<StudentAnalytics>(`/student/analytics?academic_year=${encodeURIComponent(ACADEMIC_YEAR)}`),
    ])
    setCourses(availableCourses)
    setEnrolments(myEnrolments)
    setProfile(studentProfile)
    setAnalytics(studentAnalytics)
  }

  useEffect(() => {
    refresh()
      .catch((requestError: unknown) =>
        setError(translateApiError(requestError)),
      )
      .finally(() => setLoading(false))
  }, [])

  const enrolledByCourse = useMemo(
    () => new Map(enrolments.map((enrolment) => [enrolment.course.code, enrolment])),
    [enrolments],
  )
  const filteredCourses = courses.filter((course) => {
    const matchesText = `${course.code} ${course.title}`
      .toLocaleLowerCase()
      .includes(query.toLocaleLowerCase())
    return matchesText && (semester === 'ALL' || course.semester === semester)
  })

  async function enroll(course: Course) {
    setBusyCourse(course.code)
    setError(null)
    try {
      try {
        await apiRequest<Enrolment>('/courses/enroll', {
          method: 'POST',
          body: JSON.stringify({ course_code: course.code, academic_year: ACADEMIC_YEAR }),
        })
      } catch (requestError) {
        const message = translateApiError(requestError)
        setError(message)
        showToast(message, 'error')
        return
      }

      showToast('Predmet bol úspešne zapísaný.')
      try {
        await refresh()
      } catch (requestError) {
        const message = translateApiError(requestError)
        setError(message)
        showToast(message, 'error')
      }
    } finally {
      setBusyCourse(null)
    }
  }

  async function unenroll(enrolment: Enrolment) {
    setBusyCourse(enrolment.course.code)
    setError(null)
    try {
      try {
        await apiRequest<{ detail: string }>(`/enrolments/unenroll/${enrolment.id}`, {
          method: 'DELETE',
        })
      } catch (requestError) {
        const message = translateApiError(requestError)
        setError(message)
        showToast(message, 'error')
        return
      }

      showToast('Predmet bol úspešne odhlásený.')
      try {
        await refresh()
      } catch (requestError) {
        const message = translateApiError(requestError)
        setError(message)
        showToast(message, 'error')
      }
    } finally {
      setBusyCourse(null)
    }
  }

  const currentUser = profile ?? user

  return (
    <>
      <PageHeader
        title={`Vitaj, ${currentUser.first_name}`}
        subtitle={`Akademický rok ${ACADEMIC_YEAR}`}
      />

      <nav className="mb-5 overflow-x-auto border-b border-slate-200" aria-label="Študentský portál">
        <div className="flex min-w-max gap-1">
          {tabs.map((item) => (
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

      {tab === 'overview' && (
        loading || !profile || !analytics ? (
          <LoadingState />
        ) : (
          <Overview profile={profile} analytics={analytics} />
        )
      )}

      {tab === 'enrolment' && (
        <Enrollment
          loading={loading}
          courses={filteredCourses}
          enrolments={enrolments}
          enrolledByCourse={enrolledByCourse}
          query={query}
          semester={semester}
          busyCourse={busyCourse}
          onQueryChange={setQuery}
          onSemesterChange={setSemester}
          onEnroll={enroll}
          onUnenroll={unenroll}
        />
      )}

      {tab === 'timetable' && (
        <TimetableGrid
          endpoint="/timetable/student"
          emptyMessage={
            enrolments.some((enrolment) => enrolment.status === 'ZAPISANY')
              ? 'Pre aktuálny rozvrh nie sú dostupné žiadne hodiny.'
              : 'Zatiaľ nemáte zapísané žiadne predmety.'
          }
        />
      )}
      {tab === 'study-plan' && <StudentStudyPlan />}
    </>
  )
}

function Overview({
  profile,
  analytics,
}: {
  profile: StudentProfile
  analytics: StudentAnalytics
}) {
  const initials = `${profile.first_name[0] ?? ''}${profile.last_name[0] ?? ''}`.toUpperCase()
  const totalGradeCount = Object.values(analytics.grade_distribution)
    .reduce((total, count) => total + count, 0)
  const maxGradeCount = Math.max(1, ...Object.values(analytics.grade_distribution))

  return (
    <div className="space-y-5">
      <section className="flex flex-col gap-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div className="flex size-16 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xl font-bold text-blue-700">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-bold text-slate-800">{profile.first_name} {profile.last_name}</h2>
          <p className="mt-1 text-sm text-slate-500">{profile.email}</p>
        </div>
        <div className="grid gap-2 text-sm sm:grid-cols-2 sm:gap-x-6">
          <ProfileField label="Osobné číslo" value={profile.personal_number ?? '—'} />
          <ProfileField label="Ročník" value={profile.study_year ? `${profile.study_year}. ročník` : '—'} />
          <ProfileField label="Študijný program" value={profile.study_program ?? '—'} />
          <ProfileField label="Katedra" value={profile.department ?? '—'} />
        </div>
      </section>

      <section aria-label="Študijné ukazovatele" className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="ECTS tento semester"
          value={`${profile.current_ects} / ${profile.required_ects}`}
          detail={`${profile.earned_ects} ECTS získaných celkovo`}
          icon={<GraduationCap className="size-5" />}
        />
        <MetricCard
          label="Vážený študijný priemer"
          value={profile.weighted_average?.toFixed(2) ?? '—'}
          detail="Počítaný podľa ECTS kreditov"
          icon={<BookOpen className="size-5" />}
        />
        <MetricCard
          label="Absolvované predmety"
          value={String(profile.completed_courses)}
          detail="Počet úspešne ukončených predmetov"
          icon={<GraduationCap className="size-5" />}
        />
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-800">ECTS podľa semestra</h2>
          <div className="mt-5 space-y-5">
            {analytics.semester_ects.map((semester) => {
              const percent = Math.min(100, (semester.completed_ects / 34) * 100)
              return (
                <div key={semester.semester}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="text-slate-600">{semesterNames[semester.semester]}</span>
                    <span className="font-semibold tabular-nums text-slate-800">
                      {semester.completed_ects} / 34 ECTS
                    </span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${percent}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{semester.enrolled_ects} ECTS zapísaných</p>
                </div>
              )
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-800">Rozdelenie známok</h2>
          {totalGradeCount === 0 ? (
            <p className="mt-4 flex h-40 items-center justify-center text-sm text-slate-500">
              Zatiaľ nemáte žiadne hodnotenia.
            </p>
          ) : (
            <div className="mt-4 flex h-40 items-end justify-around gap-3 border-b border-slate-200 px-2">
              {(['A', 'B', 'C', 'D', 'E', 'FX'] as const).map((grade) => {
                const count = analytics.grade_distribution[grade]
                const height = count ? Math.max(8, (count / maxGradeCount) * 100) : 0
                return (
                  <div key={grade} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <span className="text-xs font-medium text-slate-600">{count}</span>
                    <div className={`w-full max-w-10 rounded-t-md ${gradeColors[grade]}`} style={{ height: `${height}%` }} />
                    <span className="pb-2 text-xs font-bold text-slate-700">{grade}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

function Enrollment({
  loading,
  courses,
  enrolments,
  enrolledByCourse,
  query,
  semester,
  busyCourse,
  onQueryChange,
  onSemesterChange,
  onEnroll,
  onUnenroll,
}: {
  loading: boolean
  courses: Course[]
  enrolments: Enrolment[]
  enrolledByCourse: Map<string, Enrolment>
  query: string
  semester: 'ALL' | Semester
  busyCourse: string | null
  onQueryChange: (value: string) => void
  onSemesterChange: (value: 'ALL' | Semester) => void
  onEnroll: (course: Course) => void
  onUnenroll: (enrolment: Enrolment) => void
}) {
  const activeBySemester = (['ZIMNY', 'LETNY'] as const).map((item) => ({
    semester: item,
    credits: enrolments
      .filter((entry) => entry.course.semester === item && entry.status === 'ZAPISANY')
      .reduce((sum, entry) => sum + entry.course.credits, 0),
  }))

  return (
    <div className="space-y-5">
      <section className="grid gap-3 sm:grid-cols-2">
        {activeBySemester.map((item) => (
          <div key={item.semester} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex justify-between text-sm">
              <span className="font-medium text-slate-700">{semesterNames[item.semester]}</span>
              <span className={`font-semibold ${item.credits >= 34 ? 'text-red-600' : 'text-blue-700'}`}>
                {item.credits} / 34 ECTS
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${item.credits >= 34 ? 'bg-red-500' : 'bg-blue-600'}`}
                style={{ width: `${Math.min(100, (item.credits / 34) * 100)}%` }}
              />
            </div>
            {item.credits >= 34 && (
              <p className="mt-2 text-xs text-red-600">Bol dosiahnutý maximálny limit pre semester.</p>
            )}
          </div>
        ))}
      </section>
      {!loading && !enrolments.some((entry) => entry.status === 'ZAPISANY') && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 shadow-sm">
          Zatiaľ nemáte zapísané žiadne predmety.
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-slate-800">Katalóg predmetov</h2>
            <p className="mt-1 text-sm text-slate-500">Vyhľadávanie a zápis pre akademický rok {ACADEMIC_YEAR}</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative">
              <span className="sr-only">Hľadať predmet</span>
              <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(event) => onQueryChange(event.target.value)}
                placeholder="Kód alebo názov"
                className="rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm"
              />
            </label>
            <select
              aria-label="Filtrovať podľa semestra"
              value={semester}
              onChange={(event) => onSemesterChange(event.target.value as 'ALL' | Semester)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="ALL">Všetky semestre</option>
              <option value="ZIMNY">Zimný</option>
              <option value="LETNY">Letný</option>
            </select>
          </div>
        </div>
        {loading ? (
          <LoadingState />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Kód</th>
                  <th className="px-3 py-3 font-medium">Názov predmetu</th>
                  <th className="px-3 py-3 font-medium">Semester</th>
                  <th className="px-3 py-3 font-medium">ECTS</th>
                  <th className="px-3 py-3 font-medium">Garant / miestnosť</th>
                  <th className="px-5 py-3 font-medium">Akcia</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {courses.map((course) => {
                  const enrolment = enrolledByCourse.get(course.code)
                  return (
                    <tr key={course.code}>
                      <td className="px-5 py-3 font-mono font-semibold">{course.code}</td>
                      <td className="px-3 py-3">{course.title}</td>
                      <td className="px-3 py-3 text-slate-600">{semesterNames[course.semester]}</td>
                      <td className="px-3 py-3 font-semibold">{course.credits}</td>
                      <td className="px-3 py-3 text-slate-600">
                        {course.guarantor_name ?? '—'} · {course.room ?? '—'}
                      </td>
                      <td className="px-5 py-3">
                        {enrolment ? (
                          <div className="flex items-center gap-2">
                            <span className={`rounded-full px-2 py-1 text-xs ${statusColors[enrolment.status]}`}>
                              {enrolment.status}
                            </span>
                            {enrolment.status === 'ZAPISANY' && (
                              <button
                                type="button"
                                disabled={busyCourse !== null}
                                onClick={() => onUnenroll(enrolment)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-red-600 disabled:opacity-50"
                              >
                                {busyCourse === course.code && <Loader2 className="size-3 animate-spin" />}
                                {busyCourse === course.code ? 'Odhlasujem…' : 'Zrušiť zápis'}
                              </button>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={busyCourse !== null}
                            onClick={() => onEnroll(course)}
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                          >
                            {busyCourse === course.code && <Loader2 className="size-3 animate-spin" />}
                            {busyCourse === course.code ? 'Zapisujem…' : '+ Zapísať'}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
                {courses.length === 0 && (
                  <tr><td colSpan={6} className="px-5 py-8 text-center text-slate-500">Nenašli sa žiadne predmety.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

function ProfileField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <UserRound className="mt-0.5 size-4 shrink-0 text-slate-400" />
      <div>
        <p className="text-xs text-slate-500">{label}</p>
        <p className="font-medium text-slate-800">{value}</p>
      </div>
    </div>
  )
}

function MetricCard({
  label,
  value,
  detail,
  icon,
}: {
  label: string
  value: string
  detail: string
  icon: React.ReactNode
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{label}</p>
        <span className="text-blue-600">{icon}</span>
      </div>
      <p className="mt-2 text-2xl font-bold text-slate-800 tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{detail}</p>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-12 text-sm text-slate-500">
      <Loader2 className="size-4 animate-spin" />
      Načítavam údaje…
    </div>
  )
}
