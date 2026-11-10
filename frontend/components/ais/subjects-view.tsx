import { ECTS_LIMIT, findSubject, type Enrolment } from '@/lib/ais-data'
import { PageHeader } from './page-header'

export function getEctsTotals(enrolments: Enrolment[]) {
  let enrolled = 0
  let earned = 0
  for (const e of enrolments) {
    const ects = findSubject(e.code)?.ects ?? 0
    enrolled += ects
    if (e.grade && e.grade !== 'FX') earned += ects
  }
  return { enrolled, earned }
}

interface SubjectsViewProps {
  enrolments: Enrolment[]
  onOpenEnrol: () => void
}

export function SubjectsView({ enrolments, onOpenEnrol }: SubjectsViewProps) {
  const { enrolled, earned } = getEctsTotals(enrolments)
  const usage = Math.min(100, (enrolled / ECTS_LIMIT) * 100)

  return (
    <>
      <PageHeader
        title="Študentský portál AIS TUKE"
        subtitle="Akademický rok 2026/2027"
        action={
          <button
            type="button"
            onClick={onOpenEnrol}
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            + Zapísať nový predmet
          </button>
        }
      />

      <section aria-label="Prehľad štúdia" className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Zapísané predmety</p>
          <p className="mt-1 text-2xl font-bold text-slate-800">{enrolments.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Získané/Zapísané ECTS</p>
          <p className="mt-1 text-2xl font-bold text-blue-600">
            {earned} / {enrolled} ECTS
          </p>
          <div
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-label="Využitie kreditového limitu"
            aria-valuemin={0}
            aria-valuemax={ECTS_LIMIT}
            aria-valuenow={enrolled}
          >
            <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${usage}%` }} />
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            Limit {ECTS_LIMIT} ECTS · voľné {Math.max(0, ECTS_LIMIT - enrolled)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Vážený študijný priemer (VŠP)</p>
          <p className="mt-1 text-2xl font-bold text-green-600">1.45</p>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <h2 className="text-sm font-semibold text-slate-800">Zapísané predmety</h2>
          <span className="rounded-md bg-green-50 px-2 py-0.5 text-xs font-medium text-green-600">Zimný semester</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">Kód</th>
                <th scope="col" className="px-5 py-3 font-medium">Názov predmetu</th>
                <th scope="col" className="px-5 py-3 font-medium">Kredity</th>
                <th scope="col" className="px-5 py-3 font-medium">Body (Priebežné / Skúška)</th>
                <th scope="col" className="px-5 py-3 font-medium">Známka</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {enrolments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-400">
                    Zatiaľ nemáš zapísané žiadne predmety.
                  </td>
                </tr>
              ) : (
                enrolments.map((e) => {
                  const subject = findSubject(e.code)
                  return (
                    <tr key={e.code} className="bg-white transition-colors hover:bg-slate-50">
                      <td className="px-5 py-3 font-mono font-bold text-slate-800">{e.code}</td>
                      <td className="px-5 py-3 font-medium text-slate-800">{subject?.name}</td>
                      <td className="px-5 py-3">{subject?.ects} ECTS</td>
                      <td className="px-5 py-3 tabular-nums">
                        {e.continuousPoints.toFixed(1)} / {e.examPoints === null ? '–' : e.examPoints.toFixed(1)}
                      </td>
                      <td className={e.grade ? 'px-5 py-3 font-bold text-blue-600' : 'px-5 py-3 font-bold text-slate-400'}>
                        {e.grade ?? '–'}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
