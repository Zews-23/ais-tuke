import { BookOpen, Gauge, GraduationCap } from 'lucide-react'
import { ECTS_LIMIT } from '@/lib/ais-data'
import { cn } from '@/lib/utils'

interface CreditSummaryProps {
  enrolledEcts: number
  enrolledCount: number
}

function loadTone(ratio: number) {
  if (ratio >= 1) return { bar: 'bg-red-600', text: 'text-red-600', badge: 'bg-red-50 text-red-600', label: 'Limit vyčerpaný' }
  if (ratio >= 0.85) return { bar: 'bg-amber-500', text: 'text-amber-600', badge: 'bg-amber-50 text-amber-600', label: 'Blízko limitu' }
  return { bar: 'bg-blue-600', text: 'text-blue-600', badge: 'bg-green-50 text-green-600', label: 'V limite' }
}

export function CreditSummary({ enrolledEcts, enrolledCount }: CreditSummaryProps) {
  const ratio = enrolledEcts / ECTS_LIMIT
  const percent = Math.min(100, Math.round(ratio * 100))
  const tone = loadTone(ratio)
  const remaining = Math.max(0, ECTS_LIMIT - enrolledEcts)

  const stats = [
    { label: 'Zapísané predmety', value: String(enrolledCount), icon: BookOpen },
    { label: 'Riadne ECTS', value: String(enrolledEcts), icon: GraduationCap },
    { label: 'Strop na semester', value: `${ECTS_LIMIT} ECTS`, icon: Gauge },
  ]

  return (
    <section aria-labelledby="credit-limit-title" className="mb-6 flex flex-col gap-4">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="credit-limit-title" className="text-sm font-medium text-slate-500">
              Kreditný limit
            </h2>
            <p className="mt-1 text-3xl font-bold tracking-tight text-slate-800 tabular-nums">
              <span className={tone.text}>{enrolledEcts}</span>
              <span className="text-slate-300"> / </span>
              {ECTS_LIMIT} <span className="text-lg font-semibold text-slate-500">ECTS</span>
            </p>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className={cn('rounded-md px-2 py-0.5 text-xs font-medium', tone.badge)}>{tone.label}</span>
            <span className="text-slate-500 tabular-nums">
              {percent}% · zostáva <span className="font-semibold text-slate-800">{remaining} ECTS</span>
            </span>
          </div>
        </div>

        <div
          className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-label="Využitie kreditového limitu"
          aria-valuemin={0}
          aria-valuemax={ECTS_LIMIT}
          aria-valuenow={enrolledEcts}
          aria-valuetext={`${enrolledEcts} z ${ECTS_LIMIT} ECTS`}
        >
          <div className={cn('h-full rounded-full transition-all duration-500', tone.bar)} style={{ width: `${percent}%` }} />
        </div>
        <div className="mt-1.5 flex justify-between text-xs text-slate-400 tabular-nums" aria-hidden="true">
          <span>0</span>
          <span>{ECTS_LIMIT} ECTS</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm text-slate-500">{label}</p>
              <p className="text-xl font-bold text-slate-800 tabular-nums">{value}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
