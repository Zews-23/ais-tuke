'use client'

import { useCallback, useEffect, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import type { UserRole } from '@/lib/api'

export function usePortalTab<T extends string>(
  role: UserRole,
  allowedTabs: readonly T[],
  defaultTab: T,
) {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const queryTab = searchParams.get('tab')
  const storageKey = `ais_active_tab_${role}`

  const resolveTab = useCallback((requestedTab: string | null): T => {
    const urlTab = allowedTabs.find((allowedTab) => allowedTab === requestedTab)
    if (urlTab) return urlTab

    if (typeof window !== 'undefined') {
      const savedTab = window.sessionStorage.getItem(storageKey)
      const sessionTab = allowedTabs.find((allowedTab) => allowedTab === savedTab)
      if (sessionTab) return sessionTab
    }

    return defaultTab
  }, [allowedTabs, defaultTab, storageKey])

  const [tab, setTab] = useState<T>(() => resolveTab(queryTab))

  useEffect(() => {
    const resolvedTab = resolveTab(queryTab)
    setTab(resolvedTab)
    window.sessionStorage.setItem(storageKey, resolvedTab)

    if (queryTab !== resolvedTab) {
      router.replace(`${pathname}?tab=${encodeURIComponent(resolvedTab)}`, { scroll: false })
    }
  }, [pathname, queryTab, resolveTab, router, storageKey])

  const selectTab = useCallback((nextTab: T) => {
    if (!allowedTabs.includes(nextTab)) return
    setTab(nextTab)
    window.sessionStorage.setItem(storageKey, nextTab)
    router.push(`${pathname}?tab=${encodeURIComponent(nextTab)}`, { scroll: false })
  }, [allowedTabs, pathname, router, storageKey])

  return [tab, selectTab] as const
}
