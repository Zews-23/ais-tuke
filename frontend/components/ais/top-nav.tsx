'use client'

import { LogOut } from 'lucide-react'
import { student } from '@/lib/ais-data'
import { cn } from '@/lib/utils'

export type PortalTab = 'predmety' | 'zapis' | 'rozvrh' | 'skusky' | 'dokumenty'

const tabs: { id: PortalTab; label: string }[] = [
  { id: 'predmety', label: 'Predmety' },
  { id: 'zapis', label: 'Zápis predmetov' },
  { id: 'rozvrh', label: 'Rozvrh' },
  { id: 'skusky', label: 'Skúšky' },
  { id: 'dokumenty', label: 'Dokumenty' },
]

interface TopNavProps {
  activeTab: PortalTab
  onTabChange: (tab: PortalTab) => void
  onLogout: () => void
}

export function TopNav({ activeTab, onTabChange, onLogout }: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <button
          type="button"
          onClick={() => onTabChange('predmety')}
          className="flex items-center gap-2 rounded-lg py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          aria-label="AIS TUKE – späť na predmety"
        >
          <span
            className="flex size-8 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white"
            aria-hidden="true"
          >
            TU
          </span>
          <span className="hidden text-sm font-bold text-slate-800 sm:inline">AIS TUKE</span>
        </button>

        <div className="flex items-center gap-3">
          <div className="hidden text-right md:block">
            <p className="text-sm font-medium text-slate-800">
              {student.name} <span className="font-normal text-slate-500">({student.role})</span>
            </p>
            <p className="text-xs text-slate-400">
              Osobné číslo: <span className="font-mono tabular-nums">{student.personalNumber}</span>
            </p>
          </div>
          <span
            className="flex size-8 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700"
            aria-hidden="true"
          >
            {student.initials}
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

      <nav className="mx-auto max-w-5xl overflow-x-auto px-4 sm:px-6" aria-label="Hlavná navigácia">
        <ul className="flex gap-1">
          {tabs.map((tab) => {
            const isActive = tab.id === activeTab
            return (
              <li key={tab.id}>
                <button
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    '-mb-px border-b-2 px-3 py-2.5 text-sm whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600',
                    isActive
                      ? 'border-blue-600 font-semibold text-blue-600'
                      : 'border-transparent font-medium text-slate-500 hover:border-slate-300 hover:text-slate-800',
                  )}
                >
                  {tab.label}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>
    </header>
  )
}
