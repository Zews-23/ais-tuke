'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { apiRequest, translateApiError, type GradeType, type StudentRosterEntry } from '@/lib/api'
import { useToast } from './toast-provider'

const grades: GradeType[] = ['A', 'B', 'C', 'D', 'E', 'FX']

export function GradingTable({
  students,
  onSaved,
}: {
  students: StudentRosterEntry[]
  onSaved: () => Promise<void>
}) {
  const showToast = useToast()
  const [values, setValues] = useState<Record<number, { midterm: string; exam: string; grade: string }>>({})
  const [savingId, setSavingId] = useState<number | null>(null)
  const [messages, setMessages] = useState<Record<number, string>>({})

  useEffect(() => {
    setValues(
      Object.fromEntries(
        students.map((entry) => [
          entry.enrolment_id,
          {
            midterm: entry.grade?.midterm_points?.toString() ?? '',
            exam: entry.grade?.exam_points?.toString() ?? '',
            grade: entry.grade?.final_grade ?? '',
          },
        ]),
      ),
    )
  }, [students])

  function updateValue(
    enrolmentId: number,
    field: 'midterm' | 'exam' | 'grade',
    value: string,
  ) {
    setValues((current) => ({
      ...current,
      [enrolmentId]: { ...current[enrolmentId], [field]: value },
    }))
  }

  async function save(event: FormEvent<HTMLFormElement>, entry: StudentRosterEntry) {
    event.preventDefault()
    const form = values[entry.enrolment_id]
    if (!form) return
    setSavingId(entry.enrolment_id)
    setMessages((current) => ({ ...current, [entry.enrolment_id]: '' }))

    try {
      await apiRequest(`/grades/${entry.enrolment_id}`, {
        method: 'PUT',
        body: JSON.stringify({
          midterm_points: form.midterm === '' ? null : Number(form.midterm),
          exam_points: form.exam === '' ? null : Number(form.exam),
          final_grade: form.grade === '' ? null : form.grade,
        }),
      })
      setMessages((current) => ({ ...current, [entry.enrolment_id]: 'Uložené' }))
      showToast('Známka bola úspešne uložená.')
      await onSaved()
    } catch (requestError) {
      const message = translateApiError(requestError)
      setMessages((current) => ({
        ...current,
        [entry.enrolment_id]: message,
      }))
      showToast(message, 'error')
    } finally {
      setSavingId(null)
    }
  }

  if (students.length === 0) {
    return <p className="p-8 text-center text-sm text-slate-500">V tomto predmete zatiaľ nie sú zapísaní študenti.</p>
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-5 py-3 font-medium">Študent</th>
            <th className="px-3 py-3 font-medium">Priebežné / 40</th>
            <th className="px-3 py-3 font-medium">Skúška / 60</th>
            <th className="px-3 py-3 font-medium">Známka</th>
            <th className="px-5 py-3 font-medium">Akcia</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {students.map((entry) => {
            const form = values[entry.enrolment_id]
            return (
              <tr key={entry.enrolment_id}>
                <td className="px-5 py-4">
                  <p className="font-medium text-slate-800">
                    {entry.student.first_name} {entry.student.last_name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {entry.student.email} · {entry.student.personal_number ?? 'bez osobného čísla'}
                  </p>
                </td>
                <td className="px-3 py-4">
                  <label className="sr-only" htmlFor={`midterm-${entry.enrolment_id}`}>Priebežné body</label>
                  <input
                    id={`midterm-${entry.enrolment_id}`}
                    type="number"
                    min="0"
                    max="40"
                    step="0.5"
                    value={form?.midterm ?? ''}
                    onChange={(event) => updateValue(entry.enrolment_id, 'midterm', event.target.value)}
                    className="w-24 rounded-md border border-slate-300 px-2 py-1.5 tabular-nums"
                  />
                </td>
                <td className="px-3 py-4">
                  <label className="sr-only" htmlFor={`exam-${entry.enrolment_id}`}>Skúškové body</label>
                  <input
                    id={`exam-${entry.enrolment_id}`}
                    type="number"
                    min="0"
                    max="60"
                    step="0.5"
                    value={form?.exam ?? ''}
                    onChange={(event) => updateValue(entry.enrolment_id, 'exam', event.target.value)}
                    className="w-24 rounded-md border border-slate-300 px-2 py-1.5 tabular-nums"
                  />
                </td>
                <td className="px-3 py-4">
                  <label className="sr-only" htmlFor={`grade-${entry.enrolment_id}`}>ECTS známka</label>
                  <select
                    id={`grade-${entry.enrolment_id}`}
                    value={form?.grade ?? ''}
                    onChange={(event) => updateValue(entry.enrolment_id, 'grade', event.target.value)}
                    className="rounded-md border border-slate-300 bg-white px-2 py-1.5"
                  >
                    <option value="">Bez známky</option>
                    {grades.map((grade) => <option key={grade} value={grade}>{grade}</option>)}
                  </select>
                </td>
                <td className="px-5 py-4">
                  <form onSubmit={(event) => save(event, entry)} className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={savingId !== null || !form}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      {savingId === entry.enrolment_id && <Loader2 className="size-3 animate-spin" />}
                      {savingId === entry.enrolment_id ? 'Ukladám…' : 'Uložiť'}
                    </button>
                    {messages[entry.enrolment_id] && (
                      <span role="status" className={`max-w-40 text-xs ${messages[entry.enrolment_id] === 'Uložené' ? 'text-green-700' : 'text-red-600'}`}>
                        {messages[entry.enrolment_id]}
                      </span>
                    )}
                  </form>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
