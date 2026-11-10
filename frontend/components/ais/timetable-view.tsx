import { timetable, weekDays, type ClassKind } from '@/lib/ais-data'
import { PageHeader } from './page-header'

const START_HOUR = 8
const END_HOUR = 18
const hours = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i)

const kindStyles: Record<ClassKind, string> = {
  Prednáška: 'border-blue-600 bg-blue-50 text-blue-700',
  Cvičenie: 'border-green-600 bg-green-50 text-green-700',
  Laboratórium: 'border-amber-600 bg-amber-50 text-amber-700',
}

const legendDots: Record<ClassKind, string> = {
  Prednáška: 'bg-blue-600',
  Cvičenie: 'bg-green-600',
  Laboratórium: 'bg-amber-600',
}

export function TimetableView() {
  return (
    <>
      <PageHeader title="Rozvrh hodín" subtitle="Zimný semester 2026/2027 · týždenný prehľad" />

      <div className="mb-4 flex flex-wrap gap-4 text-xs text-slate-500">
        {(Object.keys(kindStyles) as ClassKind[]).map((kind) => (
          <span key={kind} className="flex items-center gap-1.5">
            <span className={`h-3 w-1 rounded-full ${legendDots[kind]}`} aria-hidden="true" />
            {kind}
          </span>
        ))}
      </div>

      <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm" aria-label="Týždenný rozvrh">
        <div
          className="grid min-w-[720px]"
          style={{
            gridTemplateColumns: '3.5rem repeat(5, minmax(0, 1fr))',
            gridTemplateRows: `2.5rem repeat(${hours.length}, 3.5rem)`,
          }}
        >
          <div className="border-b border-slate-200 bg-slate-50" />
          {weekDays.map((day, i) => (
            <div
              key={day}
              className="flex items-center border-b border-l border-slate-200 bg-slate-50 px-3 text-xs font-medium uppercase tracking-wide text-slate-500"
              style={{ gridColumn: i + 2, gridRow: 1 }}
            >
              {day}
            </div>
          ))}

          {hours.map((hour, row) => (
            <div key={hour} className="contents">
              <div
                className="border-b border-slate-200 pr-2 pt-1 text-right text-xs tabular-nums text-slate-400"
                style={{ gridColumn: 1, gridRow: row + 2 }}
              >
                {hour}:00
              </div>
              {weekDays.map((day, col) => (
                <div
                  key={`${day}-${hour}`}
                  className="border-b border-l border-slate-100"
                  style={{ gridColumn: col + 2, gridRow: row + 2 }}
                />
              ))}
            </div>
          ))}

          {timetable.map((entry) => (
            <article
              key={entry.id}
              className={`z-10 m-1 flex flex-col overflow-hidden rounded-lg border-l-4 p-2 ${kindStyles[entry.kind]}`}
              style={{
                gridColumn: entry.day + 2,
                gridRow: `${entry.start - START_HOUR + 2} / ${entry.end - START_HOUR + 2}`,
              }}
            >
              <p className="text-xs font-semibold leading-snug text-slate-800">
                {entry.title} ({entry.kind})
              </p>
              <p className="mt-auto pt-1 text-[11px] tabular-nums">
                {entry.start}:00–{entry.end}:00 · {entry.room}
              </p>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}
