'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

type Status = { isOpen: boolean; message?: string } | null

const REFRESH_MS = 60_000

/**
 * Thin bar at the very top of every page: green when the lab is open, red when closed.
 * Reads /api/lab-status in the browser, so pages stay static and the bar stays current
 * without a reload. It keeps a fixed height while loading so the page doesn't jump.
 */
export function LabStatusBanner() {
  const [status, setStatus] = useState<Status>(null)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      try {
        const res = await fetch('/api/lab-status', { cache: 'no-store' })
        if (!res.ok) return
        const data = await res.json()
        if (!cancelled) setStatus({ isOpen: Boolean(data.isOpen), message: data.message })
      } catch {
        // Keep showing the last known status; the next refresh tries again.
      }
    }

    load()
    const interval = setInterval(load, REFRESH_MS)
    // Refresh as soon as someone comes back to a tab left open in the background.
    const onVisible = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      cancelled = true
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  // green-700 / red-700 keep the small white text readable (WCAG AA contrast).
  const color =
    status === null ? 'bg-slate-700' : status.isOpen ? 'bg-green-700' : 'bg-red-700'
  const label = status === null ? 'Checking lab status…' : status.isOpen ? 'Lab is open' : 'Lab is closed'

  return (
    <Link
      href="/lab-status"
      aria-live="polite"
      className={`${color} block h-7 text-white text-xs transition-colors duration-500 hover:brightness-110`}
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8 h-full flex items-center justify-center gap-2 whitespace-nowrap">
        <span
          className={`w-2 h-2 rounded-full bg-white shrink-0 ${status?.isOpen ? 'animate-pulse' : ''}`}
          aria-hidden="true"
        />
        <span className="font-semibold uppercase tracking-wider" style={{ fontFamily: 'var(--font-display)' }}>
          {label}
        </span>
        {status?.message && (
          <span className="hidden sm:inline truncate opacity-90">· {status.message}</span>
        )}
      </div>
    </Link>
  )
}
