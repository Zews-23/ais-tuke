'use client'

import { useEffect, useState } from 'react'
import { AlertCircle, Loader2 } from 'lucide-react'
import { apiRequest, translateApiError, type TimetableSlot } from '@/lib/api'

const days: Array<{ code: TimetableSlot['day_of_week']; label: string }> = [
  { code: 'MON', label: 'Pondelok' },
  { code: 'TUE', label: 'Utorok' },
  { code: 'WED', label: 'Streda' },
  { code: 'THU', label: 'Štvrtok' },
  { code: 'FRI', label: 'Piatok' },
]

function slotPosition(time: string) {
  const [hours, minutes] = time.split(':').map(Number)
  return (hours - 8) * 2 + Math.floor(minutes / 30)
}

function durationInRows(start: string, end: string) {
  return Math.max(1, slotPosition(end) - slotPosition(start))
}

export function TimetableGrid({
  endpoint,
  emptyMessage,
}: {
  endpoint: '/timetable/student' | '/timetable/teacher'
  emptyMessage?: string
}) {
  const [slots, setSlots] = useState<TimetableSlot[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    apiRequest<TimetableSlot[]>(endpoint)
      .then(setSlots)
      .catch((requestError: unknown) =>
        setError(translateApiError(requestError)),
      )
      .finally(() => setLoading(false))
  }, [endpoint])

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-12 text-sm text-slate-500">
        <Loader2 className="size-4 animate-spin" /> Načítavam rozvrh…
      </div>
    )
  }
  if (error) {
    return (
      <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        <AlertCircle className="size-4" /> {error}
      </div>
    )
  }

  return (
    <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      {slots.length === 0 ? (
        <p className="p-8 text-center text-sm text-slate-500">
          {emptyMessage ?? 'Pre aktuálny rozvrh nie sú dostupné žiadne hodiny.'}
        </p>
      ) : (
        <div
          className="grid min-w-[900px] gap-x-2"
          style={{
            gridTemplateColumns: '4rem repeat(5, minmax(0, 1fr))',
            gridTemplateRows: '3rem repeat(20, 2.5rem)',
          }}
        >
          <div className="sticky left-0 z-10 bg-white" style={{ gridColumn: 1, gridRow: 1 }} />
          {days.map((day, index) => (
            <div
              key={day.code}
              className="flex items-center justify-center border-b border-slate-200 text-sm font-semibold text-slate-700"
              style={{ gridColumn: index + 2, gridRow: 1 }}
            >
              {day.label}
            </div>
          ))}
          {days.map((day, index) => (
            <div
              key={`column-${day.code}`}
              className="rounded-lg bg-slate-50/70"
              style={{ gridColumn: index + 2, gridRow: '2 / span 20' }}
            />
          ))}
          {Array.from({ length: 10 }, (_, index) => {
            const hour = index + 8
            return (
              <div
                key={hour}
                className="relative -top-2 text-right text-xs tabular-nums text-slate-400"
                style={{ gridColumn: 1, gridRow: `${2 + index * 2} / span 2` }}
              >
                {`${String(hour).padStart(2, '0')}:00`}
              </div>
            )
          })}
          {slots.map((slot) => {
            const start = Math.max(0, slotPosition(slot.start_time))
            const end = Math.min(20, slotPosition(slot.end_time))
            const dayIndex = days.findIndex((day) => day.code === slot.day_of_week)
            if (dayIndex < 0 || start >= 20 || end <= start) return null
            const row = 2 + start
            const span = Math.min(durationInRows(slot.start_time, slot.end_time), 20 - start)
            return (
              <article
                key={slot.id}
                className="z-10 m-0.5 overflow-hidden rounded-lg border border-blue-200 bg-blue-50 p-2 text-xs text-blue-950 shadow-sm"
                style={{
                  gridColumn: dayIndex + 2,
                  gridRow: `${row} / span ${span}`,
                }}
                title={`${slot.course_title}, ${slot.start_time}–${slot.end_time}, ${slot.room}`}
              >
                <p className="font-bold">{slot.course_code}</p>
                <p className="mt-0.5 line-clamp-2 font-medium">{slot.course_title}</p>
                <p className="mt-1 text-blue-800">{slot.start_time}–{slot.end_time}</p>
                <p className="text-blue-800">{slot.room} · {slot.slot_type === 'LECTURE' ? 'Prednáška' : 'Laboratórium'}</p>
                <p className="mt-1 truncate text-blue-700">{slot.teacher_name}</p>
                {slot.student_count !== null && slot.student_count !== undefined && (
                  <p className="text-blue-700">{slot.student_count} študentov</p>
                )}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
