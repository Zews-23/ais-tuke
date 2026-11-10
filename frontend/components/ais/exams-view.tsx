import { examTerms, formatDate, type ExamStatus } from '@/lib/ais-data'
import { PageHeader } from './page-header'

const statusStyles: Record<ExamStatus, string> = {
  hodnotené: 'bg-green-50 text-green-600',
  prihlásený: 'bg-blue-50 text-blue-600',
  'čaká na hodnotenie': 'bg-amber-50 text-amber-600',
  nesplnené: 'bg-red-50 text-red-600',
}

export function ExamsView() {
  const evaluated = examTerms.filter((e) => e.status === 'hodnotené').length

  return (
    <>
      <PageHeader
        title="Skúšky"
        subtitle={`Prihlásené termíny – zimný semester 2026/2027 · hodnotené ${evaluated} z ${examTerms.length}`}
      />

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">Predmet</th>
                <th scope="col" className="px-5 py-3 font-medium">Dátum a čas</th>
                <th scope="col" className="px-5 py-3 font-medium">Miestnosť</th>
                <th scope="col" className="px-5 py-3 font-medium">Termín</th>
                <th scope="col" className="px-5 py-3 font-medium">Stav</th>
                <th scope="col" className="px-5 py-3 font-medium">Výsledok</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {examTerms.map((exam) => (
                <tr key={exam.id} className="bg-white transition-colors hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <p className="font-mono text-xs font-bold text-slate-800">{exam.code}</p>
                    <p className="font-medium text-slate-800">{exam.title}</p>
                  </td>
                  <td className="px-5 py-3 tabular-nums">
                    <time dateTime={`${exam.date}T${exam.time}`}>
                      {formatDate(exam.date)} · {exam.time}
                    </time>
                  </td>
                  <td className="px-5 py-3">{exam.room}</td>
                  <td className="px-5 py-3">{exam.attempt}</td>
                  <td className="px-5 py-3">
                    <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${statusStyles[exam.status]}`}>
                      {exam.status}
                    </span>
                  </td>
                  <td className={exam.result ? 'px-5 py-3 font-bold text-blue-600' : 'px-5 py-3 font-bold text-slate-400'}>
                    {exam.result ?? '–'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
