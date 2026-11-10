'use client'

import { AlertCircle, Plus, SearchX, X } from 'lucide-react'
import { findDepartment, type Subject, type SubjectType } from '@/lib/ais-data'
import { cn } from '@/lib/utils'

export type CourseState = 'available' | 'enrolled' | 'limit'

const typeBadge: Record<SubjectType, string> = {
  povinný: 'bg-blue-50 text-blue-700',
  'povinne voliteľný': 'bg-amber-50 text-amber-700',
  výberový: 'bg-slate-100 text-slate-600',
}

function TypeBadges({ subject }: { subject: Subject }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <span className={cn('rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap', typeBadge[subject.type])}>
        {subject.type.charAt(0).toUpperCase() + subject.type.slice(1)}
      </span>
      <span className="rounded-md border border-slate-200 px-2 py-0.5 text-xs font-medium capitalize text-slate-500">
        {subject.semester}
      </span>
    </div>
  )
}

function CourseAction({
  subject,
  state,
  onEnrol,
  onUnenrol,
}: {
  subject: Subject
  state: CourseState
  onEnrol: () => void
  onUnenrol: () => void
}) {
  if (state === 'enrolled') {
    return (
      <button
        type="button"
        onClick={onUnenrol}
        aria-label={`Zrušiť zápis predmetu ${subject.name}`}
        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
      >
        <X className="size-4" aria-hidden="true" />
        Zrušiť zápis
      </button>
    )
  }

  if (state === 'limit') {
    const hintId = `limit-${subject.code.replace('/', '-')}`
    return (
      <div className="flex flex-col items-start gap-1 lg:items-end">
        <button
          type="button"
          disabled
          aria-describedby={hintId}
          title="Prekročený kreditový limit"
          className="inline-flex cursor-not-allowed items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-400"
        >
          <Plus className="size-4" aria-hidden="true" />
          Zapísať
        </button>
        <span id={hintId} className="inline-flex items-center gap-1 text-xs whitespace-nowrap text-red-600">
          <AlertCircle className="size-3.5" aria-hidden="true" />
          Prekročený kreditový limit
        </span>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={onEnrol}
      aria-label={`Zapísať predmet ${subject.name}`}
      className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
    >
      <Plus className="size-4" aria-hidden="true" />
      Zapísať
    </button>
  )
}

interface CourseListProps {
  courses: { subject: Subject; state: CourseState }[]
  onEnrol: (code: string) => void
  onUnenrol: (code: string) => void
  onResetFilters: () => void
}

export function CourseList({ courses, onEnrol, onUnenrol, onResetFilters }: CourseListProps) {
  if (courses.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
        <SearchX className="size-8 text-slate-300" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-slate-800">Žiadny predmet nezodpovedá filtrom</p>
        <p className="mt-1 text-sm text-slate-500">Skús upraviť vyhľadávanie alebo zmeniť semester či katedru.</p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-4 rounded-lg px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-50"
        >
          Zrušiť filtre
        </button>
      </div>
    )
  }

  return (
    <section aria-label="Zoznam predmetov" className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <table className="hidden w-full text-left text-sm lg:table">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium whitespace-nowrap">Kód</th>
            <th scope="col" className="px-4 py-3 font-medium">Názov predmetu & opis</th>
            <th scope="col" className="px-4 py-3 font-medium">Katedra</th>
            <th scope="col" className="px-4 py-3 font-medium">Typ & semester</th>
            <th scope="col" className="px-4 py-3 font-medium">ECTS</th>
            <th scope="col" className="px-4 py-3 font-medium">Garant</th>
            <th scope="col" className="px-4 py-3 text-right font-medium">Akcia</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {courses.map(({ subject, state }) => (
            <tr
              key={subject.code}
              className={cn('align-top transition-colors hover:bg-slate-50', state === 'enrolled' && 'bg-green-50/30')}
            >
              <td className="px-4 py-4 font-mono font-bold whitespace-nowrap text-slate-800">{subject.code}</td>
              <td className="min-w-56 px-4 py-4">
                <p className="font-medium text-slate-800">{subject.name}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{subject.description}</p>
              </td>
              <td className="max-w-44 px-4 py-4 text-xs leading-relaxed text-slate-600">
                {findDepartment(subject.department)?.name}
              </td>
              <td className="px-4 py-4">
                <TypeBadges subject={subject} />
              </td>
              <td className="px-4 py-4 font-bold whitespace-nowrap text-slate-800 tabular-nums">{subject.ects} ECTS</td>
              <td className="max-w-40 px-4 py-4 text-xs leading-relaxed text-slate-600">{subject.guarantor}</td>
              <td className="px-4 py-4 text-right">
                <CourseAction
                  subject={subject}
                  state={state}
                  onEnrol={() => onEnrol(subject.code)}
                  onUnenrol={() => onUnenrol(subject.code)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="divide-y divide-slate-200 lg:hidden">
        {courses.map(({ subject, state }) => (
          <li key={subject.code} className={cn('flex flex-col gap-3 p-4 sm:p-5', state === 'enrolled' && 'bg-green-50/30')}>
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="font-mono text-xs font-bold text-slate-800">{subject.code}</p>
                <p className="mt-0.5 font-medium text-slate-800">{subject.name}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{subject.description}</p>
              </div>
              <p className="shrink-0 font-bold text-slate-800 tabular-nums">{subject.ects} ECTS</p>
            </div>
            <TypeBadges subject={subject} />
            <dl className="grid gap-1 text-xs text-slate-500 sm:grid-cols-2">
              <div>
                <dt className="sr-only">Katedra</dt>
                <dd>{findDepartment(subject.department)?.name}</dd>
              </div>
              <div>
                <dt className="sr-only">Garant</dt>
                <dd className="sm:text-right">{subject.guarantor}</dd>
              </div>
            </dl>
            <div className="flex justify-end">
              <CourseAction
                subject={subject}
                state={state}
                onEnrol={() => onEnrol(subject.code)}
                onUnenrol={() => onUnenrol(subject.code)}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}