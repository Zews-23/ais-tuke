'use client'

import { LogOut } from 'lucide-react'
import { roleOf, type UserProfile } from '@/lib/api'

const roleLabels = {
  student: 'Študent',
  teacher: 'Učiteľ',
  admin: 'Administrátor',
} as const

export function TopNav({
  user,
  onLogout,
}: {
  user: UserProfile
  onLogout: () => void
}) {
  const displayName = [user.title_before, user.first_name, user.last_name, user.title_after]
    .filter(Boolean)
    .join(' ')
  const initials = `${user.first_name[0] ?? ''}${user.last_name[0] ?? ''}`.toUpperCase()

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          <span
            className="flex size-8 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white"
            aria-hidden="true"
          >
            TU
          </span>
          <span className="text-sm font-bold text-slate-800">AIS TUKE</span>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium text-slate-800">{displayName}</p>
            <p className="text-xs text-slate-500">
              {roleLabels[roleOf(user)]} · {user.email}
            </p>
          </div>
          <span
            className="flex size-9 items-center justify-center rounded-full bg-blue-50 text-xs font-semibold text-blue-700"
            aria-hidden="true"
          >
            {initials}
          </span>
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Odhlásiť
          </button>
        </div>
      </div>
    </header>
  )
}
