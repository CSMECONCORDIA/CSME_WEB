'use client'

import { useEffect, useRef } from 'react'

// Cloudflare Turnstile: a free "are you human" check, usually invisible to visitors.
// The widget adds a hidden "cf-turnstile-response" field to the surrounding form,
// which the server checks before sending any email.

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string
  reset: (widgetId: string) => void
  remove: (widgetId: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let scriptPromise: Promise<void> | null = null

function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve()
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_SRC
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      scriptPromise = null
      reject(new Error('Turnstile failed to load'))
    }
    document.head.appendChild(script)
  })
  return scriptPromise
}

type Props = {
  siteKey: string
  /** Called with true once the visitor has passed, false when the pass expires or fails. */
  onReadyChange: (ready: boolean) => void
  /** Increase this number to get a fresh check, e.g. after a message is sent (each pass works once). */
  resetKey: number
}

export function Turnstile({ siteKey, onReadyChange, resetKey }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const widgetId = useRef<string | null>(null)
  const onReady = useRef(onReadyChange)
  onReady.current = onReadyChange

  useEffect(() => {
    let cancelled = false
    loadScript()
      .then(() => {
        if (cancelled || !container.current || !window.turnstile) return
        widgetId.current = window.turnstile.render(container.current, {
          sitekey: siteKey,
          theme: 'auto',
          callback: () => onReady.current(true),
          'expired-callback': () => onReady.current(false),
          'error-callback': () => onReady.current(false),
        })
      })
      .catch(() => onReady.current(false))

    return () => {
      cancelled = true
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current)
      widgetId.current = null
    }
  }, [siteKey])

  useEffect(() => {
    if (resetKey === 0 || !widgetId.current || !window.turnstile) return
    onReady.current(false)
    window.turnstile.reset(widgetId.current)
  }, [resetKey])

  return <div ref={container} className="min-h-[65px]" />
}
