'use client'

import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { ECTS_LIMIT, findSubject, subjectCatalog, type Enrolment } from '@/lib/ais-data'
import { getEctsTotals } from './subjects-view'

type Status = 'idle' | 'limit-error' | 'success'

interface EnrolModalProps {
  enrolments: Enrolment[]
  onEnrol: (code: string) => void
  onClose: () => void
}

export function EnrolModal({ enrolments, onEnrol, onClose }: EnrolModalProps) {
  const titleId = useId()
  const selectRef = useRef<HTMLSelectElement>(null)
  const closeTimer = useRef<number | null>(null)
  const enrolledCodes = new Set(enrolments.map((e) => e.code))
  const firstAvailable = subjectCatalog.find((s) => !enrolledCodes.has(s.code))?.code ?? ''
  const [selected, setSelected] = useState(firstAvailable)
  const [status, setStatus] = useState<Status>('idle')
  const freeEcts = ECTS_LIMIT - getEctsTotals(enrolments).enrolled

  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null
    selectRef.current?.focus()
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onCloseRef.current()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      if (closeTimer.current) window.clearTimeout(closeTimer.current)
      previouslyFocused?.focus()
    }
  }, [])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'success') return
    const subject = findSubject(selected)
    if (!subject || enrolledCodes.has(subject.code)) return

    if (subject.ects > freeEcts) {
      setStatus('limit-error')
      return
    }

    setStatus('success')
    closeTimer.current = window.setTimeout(() => {
      onEnrol(subject.code)
      onClose()
    }, 900)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <h2 id={titleId} className="text-xl font-bold text-slate-800">
          Zápis nového predmetu
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {'Voľné kredity: '}
          <span className="font-medium text-slate-700">{freeEcts} ECTS</span>
          {` z limitu ${ECTS_LIMIT}`}
        </p>

        <div aria-live="polite">
          {status === 'limit-error' && (
            <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
              Zápisom predmetu by si prekročil maximálny limit {ECTS_LIMIT} ECTS na semester.
            </div>
          )}
          {status === 'success' && (
            <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-600">
              Predmet bol úspešne zapísaný!
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-4">
          <label htmlFor="subject" className="mb-1.5 block text-sm font-medium text-slate-700">
            Vyber predmet
          </label>
          <select
            id="subject"
            ref={selectRef}
            value={selected}
            onChange={(e) => {
              setSelected(e.target.value)
              setStatus('idle')
            }}
            disabled={status === 'success'}
            className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 disabled:opacity-70"
          >
            {subjectCatalog.map((s) => {
              const taken = enrolledCodes.has(s.code)
              return (
                <option key={s.code} value={s.code} disabled={taken}>
                  [{s.code}] {s.name} ({s.ects} ECTS){taken ? ' – zapísaný' : ''}
                </option>
              )
            })}
          </select>

          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-800"
            >
              Zrušiť
            </button>
            <button
              type="submit"
              disabled={!selected || status === 'success'}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              Zapísať predmet
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
