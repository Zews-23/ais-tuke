'use client'

import { Search, X } from 'lucide-react'
import { departments, type Semester, type SubjectType } from '@/lib/ais-data'
import { cn } from '@/lib/utils'

export type TypeFilter = 'all' | SubjectType

export const typeFilters: { id: TypeFilter; label: string }[] = [
  { id: 'all', label: 'Všetky predmety' },
  { id: 'povinný', label: 'Povinné' },
  { id: 'povinne voliteľný', label: 'Povinne voliteľné' },
  { id: 'výberový', label: 'Výberové' },
]

const semesters: { id: Semester; label: string }[] = [
  { id: 'zimný', label: 'Zimný' },
  { id: 'letný', label: 'Letný' },
]

interface CourseFiltersProps {
  query: string
  onQueryChange: (value: string) => void
  typeFilter: TypeFilter
  onTypeFilterChange: (value: TypeFilter) => void
  typeCounts: Record<TypeFilter, number>
  semester: Semester
  onSemesterChange: (value: Semester) => void
  department: string
  onDepartmentChange: (value: string) => void
}

export function CourseFilters({
  query,
  onQueryChange,
  typeFilter,
  onTypeFilterChange,
  typeCounts,
  semester,
  onSemesterChange,
  department,
  onDepartmentChange,
}: CourseFiltersProps) {
  return (
    <section aria-label="Vyhľadávanie a filtre" className="mb-4 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <label htmlFor="course-search" className="sr-only">
            Hľadať predmet podľa názvu alebo kódu
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            id="course-search"
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Hľadať podľa názvu alebo kódu, napr. KPI/AIS, Architektúra…"
            className="w-full rounded-lg border border-slate-300 py-2.5 pr-9 pl-9 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              className="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Vymazať vyhľadávanie"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div role="radiogroup" aria-label="Semester" className="flex rounded-lg bg-slate-100 p-1">
            {semesters.map((s) => {
              const active = s.id === semester
              return (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onSemesterChange(s.id)}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600',
                    active ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800',
                  )}
                >
                  {s.label}
                </button>
              )
            })}
          </div>

          <label htmlFor="department-filter" className="sr-only">
            Katedra
          </label>
          <select
            id="department-filter"
            value={department}
            onChange={(e) => onDepartmentChange(e.target.value)}
            className="min-w-0 rounded-lg border border-slate-300 bg-white py-2.5 pr-8 pl-3 text-sm text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 md:w-64"
          >
            <option value="all">Všetky katedry</option>
            {departments.map((d) => (
              <option key={d.code} value={d.code}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div role="tablist" aria-label="Typ predmetu" className="flex flex-wrap gap-2">
        {typeFilters.map((f) => {
          const active = f.id === typeFilter
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTypeFilterChange(f.id)}
              className={cn(
                'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600',
                active
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-800',
              )}
            >
              {f.label}
              <span
                className={cn(
                  'rounded-full px-1.5 text-xs tabular-nums',
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500',
                )}
              >
                {typeCounts[f.id]}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
