'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Script from 'next/script'
import { Button, Card, PlateInput } from '@/components/ui'
import { REVIEW_REASON_LABELS, type ReviewReason } from '@/lib/schemas'
import { submitReviewRequest } from './actions'

const input =
  'mt-1 block min-h-11 w-full rounded-xl border-[1.5px] border-line bg-surface px-3 py-2 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue'
const labelCls = 'block text-sm font-bold text-ink'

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
      <p role="alert" className="mt-1 text-sm font-semibold text-red-700 dark:text-red-300">
        {error.message}
      </p>
    ) : null

  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="afterInteractive" onReady={renderWidget} />
      {done && (
        <p role="status" className="rounded-2xl border border-line bg-soft p-4 font-semibold text-ink">
          Thanks. We&apos;ll review it and reply by email.
        </p>
      )}
      <Card>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {reportId && <input type="hidden" name="report" value={reportId} />}
        {fieldError('reportId')}

        <label className={labelCls}>
          Plate number
          <PlateInput name="plate" required defaultValue={defaultPlate} maxLength={12} className="mt-1 text-[clamp(1.25rem,7vw,2rem)]" />
          {fieldError('plate')}
        </label>

        <label className={labelCls}>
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

        <label className={labelCls}>
          Message
          <textarea
            name="message"
            rows={5}
            maxLength={1000}
            required
            onChange={(e) => setMessageLen(e.target.value.length)}
            className={input}
          />
          <span className="mt-1 flex justify-end text-xs font-normal text-muted">{messageLen}/1000</span>
          {fieldError('message')}
        </label>

        <label className={labelCls}>
          Your email
          <input name="contactEmail" type="email" required autoComplete="email" className={input} />
          {fieldError('contactEmail')}
        </label>

        <div ref={widgetEl} className="min-h-[65px]" />

        {error && !error.field && (
          <p role="alert" className="text-sm font-semibold text-red-700 dark:text-red-300">
            {error.message}
          </p>
        )}

        <Button type="submit" variant="primary" disabled={busy} className="w-full">
          {busy ? 'Sending…' : 'Send request'}
        </Button>
      </form>
      </Card>
    </>
  )
}
