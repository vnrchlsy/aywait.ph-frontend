'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Script from 'next/script'
import { REVIEW_REASON_LABELS, type ReviewReason } from '@/lib/schemas'
import { submitReviewRequest } from './actions'

const input = 'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2'

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: { sitekey: string }) => string
      reset: (id?: string) => void
      remove: (id: string) => void
    }
  }
}

export default function ReviewForm({
  defaultPlate,
  reportId,
  siteKey,
}: {
  defaultPlate: string
  reportId: string
  siteKey: string
}) {
  const [messageLen, setMessageLen] = useState(0)
  const [error, setError] = useState<{ message: string; field?: string }>()
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const widgetEl = useRef<HTMLDivElement>(null)
  const widgetId = useRef<string | null>(null)

  const renderWidget = useCallback(() => {
    if (!window.turnstile || !widgetEl.current || widgetId.current !== null) return
    widgetId.current = window.turnstile.render(widgetEl.current, { sitekey: siteKey })
  }, [siteKey])

  useEffect(() => {
    renderWidget()
    return () => {
      if (widgetId.current !== null) window.turnstile?.remove(widgetId.current)
      widgetId.current = null
    }
  }, [renderWidget])

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(undefined)
    setDone(false)
    setBusy(true)
    try {
      const res = await submitReviewRequest(new FormData(e.currentTarget))
      if (res.ok) setDone(true)
      else setError({ message: res.error, field: res.field })
    } catch {
      setError({ message: "Couldn't send your request. Try again." })
    } finally {
      setBusy(false)
      if (widgetId.current !== null) window.turnstile?.reset(widgetId.current)
    }
  }

  const fieldError = (f: string) =>
    error?.field === f ? (
      <p role="alert" className="mt-1 text-sm text-red-700">
        {error.message}
      </p>
    ) : null

  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="afterInteractive" onReady={renderWidget} />
      {done && (
        <p role="status" className="rounded-lg bg-green-50 p-4 text-green-900">
          Thanks. We&apos;ll review it and reply by email.
        </p>
      )}
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {reportId && <input type="hidden" name="report" value={reportId} />}
        {fieldError('reportId')}

        <label className="block text-sm font-medium">
          Plate number
          <input name="plate" required defaultValue={defaultPlate} autoComplete="off" className={`${input} uppercase`} />
          {fieldError('plate')}
        </label>

        <label className="block text-sm font-medium">
          Reason
          <select name="reason" required defaultValue="" className={input}>
            <option value="" disabled>
              Choose a reason
            </option>
            {(Object.keys(REVIEW_REASON_LABELS) as ReviewReason[]).map((r) => (
              <option key={r} value={r}>
                {REVIEW_REASON_LABELS[r]}
              </option>
            ))}
          </select>
          {fieldError('reason')}
        </label>

        <label className="block text-sm font-medium">
          Message
          <textarea
            name="message"
            rows={5}
            maxLength={1000}
            required
            onChange={(e) => setMessageLen(e.target.value.length)}
            className={input}
          />
          <span className="mt-1 flex justify-end text-xs font-normal text-slate-600">{messageLen}/1000</span>
          {fieldError('message')}
        </label>

        <label className="block text-sm font-medium">
          Your email
          <input name="contactEmail" type="email" required autoComplete="email" className={input} />
          {fieldError('contactEmail')}
        </label>

        <div ref={widgetEl} className="min-h-[65px]" />

        {error && !error.field && (
          <p role="alert" className="text-sm text-red-700">
            {error.message}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-amber-500 px-4 py-3 font-semibold text-slate-900 hover:bg-amber-400 disabled:opacity-60"
        >
          {busy ? 'Sending…' : 'Send request'}
        </button>
      </form>
    </>
  )
}
