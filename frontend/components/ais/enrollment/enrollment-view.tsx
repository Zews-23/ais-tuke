'use client'

import { useMemo, useState } from 'react'
import { ECTS_LIMIT, subjectCatalog, type Enrolment, type Semester } from '@/lib/ais-data'
import { PageHeader } from '../page-header'
import { getEctsTotals } from '../subjects-view'
import { CreditSummary } from './credit-summary'
import { CourseFilters, typeFilters, type TypeFilter } from './course-filters'
import { CourseList, type CourseState } from './course-list'
import { AlertTriangle } from 'lucide-react'

interface EnrollmentViewProps {
  enrolments: Enrolment[]
  onEnrol: (code: string) => void
  onUnenrol: (code: string) => void
}

function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

export function EnrollmentView({ enrolments, onEnrol, onUnenrol }: EnrollmentViewProps) {
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [semester, setSemester] = useState<Semester>('zimný')
  const [department, setDepartment] = useState('all')
  const [warningMessage, setWarningMessage] = useState<string | null>(null)

  const { enrolled: enrolledEcts } = getEctsTotals(enrolments)
  const freeEcts = ECTS_LIMIT - enrolledEcts
  const enrolledCodes = useMemo(() => new Set(enrolments.map((e) => e.code)), [enrolments])

  const baseMatches = useMemo(() => {
    const q = normalize(query)
    return subjectCatalog.filter(
      (s) =>
        s.semester === semester &&
        (department === 'all' || s.department === department) &&
        (!q || normalize(s.name).includes(q) || normalize(s.code).includes(q)),
    )
  }, [query, semester, department])

  const typeCounts = useMemo(() => {
    const counts = Object.fromEntries(typeFilters.map((f) => [f.id, 0])) as Record<TypeFilter, number>
    counts.all = baseMatches.length
    for (const s of baseMatches) counts[s.type] += 1
    return counts
  }, [baseMatches])

  const courses = baseMatches
    .filter((s) => typeFilter === 'all' || s.type === typeFilter)
    .map((subject) => {
      const state: CourseState = enrolledCodes.has(subject.code)
        ? 'enrolled'
        : subject.ects > freeEcts
          ? 'limit'
          : 'available'
      return { subject, state }
    })

  function handleAttemptEnrol(code: string) {
    const targetSubject = subjectCatalog.find((s) => s.code === code)
    if (targetSubject && enrolledEcts + targetSubject.ects > ECTS_LIMIT) {
      setWarningMessage('Prekročený kreditový limit 34 ECTS!')
      return
    }
    setWarningMessage(null)
    onEnrol(code)
  }

  function handleAttemptUnenrol(code: string) {
    setWarningMessage(null)
    onUnenrol(code)
  }

  function resetFilters() {
    setQuery('')
    setTypeFilter('all')
    setDepartment('all')
  }

  return (
    <>
      <PageHeader title="Zápis predmetov" subtitle="Akademický rok 2026/2027 · Informatika, 2. ročník Bc." />

      {warningMessage && (
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700 shadow-sm animate-shake">
          <AlertTriangle className="size-5 shrink-0 text-red-600" aria-hidden="true" />
          <div className="flex-1 text-sm font-semibold">{warningMessage}</div>
          <button
            type="button"
            onClick={() => setWarningMessage(null)}
            className="text-xs font-medium text-red-600 hover:underline"
          >
            Zavrieť
          </button>
        </div>
      )}

      <CreditSummary enrolledEcts={enrolledEcts} enrolledCount={enrolments.length} />

      <CourseFilters
        query={query}
        onQueryChange={setQuery}
        typeFilter={typeFilter}
        onTypeFilterChange={setTypeFilter}
        typeCounts={typeCounts}
        semester={semester}
        onSemesterChange={setSemester}
        department={department}
        onDepartmentChange={setDepartment}
      />

      <div className="mb-2 flex items-center justify-between px-1 text-sm">
        <h2 className="font-semibold text-slate-800">Zoznam predmetov</h2>
        <p className="text-slate-500" aria-live="polite">
          {courses.length} {courses.length === 1 ? 'predmet' : courses.length >= 2 && courses.length <= 4 ? 'predmety' : 'predmetov'}
        </p>
      </div>

      <CourseList
        courses={courses}
        onEnrol={handleAttemptEnrol}
        onUnenrol={handleAttemptUnenrol}
        onResetFilters={resetFilters}
      />
    </>
  )
}